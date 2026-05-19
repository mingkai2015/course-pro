"""Multi-format document loader with automatic metadata extraction from path.

Supported formats:
  - .md  : read as UTF-8, metadata from path
  - .txt : read as UTF-8, metadata from path
  - .pdf : convert to Markdown via pymupdf4llm (preserves tables)
  - .docx: extract text via python-docx
"""

from __future__ import annotations

import logging
import re
from pathlib import Path

from langchain_core.documents import Document

logger = logging.getLogger(__name__)

SUPPORTED_EXTENSIONS = {".md", ".txt", ".pdf", ".docx"}

CATEGORY_PREFIX_RE = re.compile(r"^\d{2}-(.+)$")

DOC_TYPE_MAP = {
    "brand": "brand",
    "campuses": "campus",
    "curriculum": "course",
    "faculty": "teacher",
    "pricing": "price",
    "enrollment": "enrollment",
    "teaching-ops": "management",
    "parent-comms": "communication",
    "ontario-education": "education",
    "success-stories": "case",
    "faq": "faq",
    "events": "activity",
    "platform": "platform",
    "compliance": "compliance",
    "industry-research": "research",
}

CAMPUS_KEYWORDS = {
    "Markham": "markham",
    "North York": "north_york",
    "Scarborough": "scarborough",
    "Mississauga": "mississauga",
}

GRADE_RE = re.compile(r"Grade\s*(\d+)[-–](\d+)", re.IGNORECASE)
SINGLE_GRADE_RE = re.compile(r"(?:Grade\s*)?(\d{1,2})(?:\s*grade)?", re.IGNORECASE)


# ---------------------------------------------------------------------------
# Metadata helpers
# ---------------------------------------------------------------------------

def _extract_category(dir_name: str) -> str:
    m = CATEGORY_PREFIX_RE.match(dir_name)
    return m.group(1) if m else dir_name


def _extract_doc_type(category: str) -> str:
    return DOC_TYPE_MAP.get(category, "general")


def _extract_grades_from_text(text: str) -> list[str]:
    grades: set[str] = set()
    for m in GRADE_RE.finditer(text):
        lo, hi = int(m.group(1)), int(m.group(2))
        for g in range(lo, hi + 1):
            grades.add(str(g))
    for m in SINGLE_GRADE_RE.finditer(text):
        grades.add(m.group(1))
    return sorted(grades, key=int) if grades else []


def _extract_campus(text: str) -> list[str]:
    found = []
    for kw, slug in CAMPUS_KEYWORDS.items():
        if kw.lower() in text.lower():
            found.append(slug)
    return found


def _build_metadata(rel: Path, text: str) -> dict:
    parts = rel.parts
    category = _extract_category(parts[0]) if len(parts) >= 2 else "general"
    subcategory = parts[1] if len(parts) >= 3 else ""
    doc_type = _extract_doc_type(category)
    grades = _extract_grades_from_text(rel.name) or _extract_grades_from_text(text[:500])
    campus = _extract_campus(text[:2000])

    return {
        "source": str(rel),
        "category": category,
        "subcategory": subcategory,
        "doc_type": doc_type,
        "grade_range": ",".join(grades) if grades else "",
        "campus": ",".join(campus) if campus else "",
        "language": "zh",
        "file_type": rel.suffix.lstrip("."),
    }


# ---------------------------------------------------------------------------
# Per-format text extraction
# ---------------------------------------------------------------------------

def _read_text_file(path: Path) -> str:
    try:
        return path.read_text(encoding="utf-8")
    except UnicodeDecodeError:
        return path.read_text(encoding="utf-8", errors="replace")


def _read_pdf_as_markdown(path: Path) -> str:
    """Use pymupdf4llm to convert PDF to Markdown, preserving tables."""
    try:
        import pymupdf4llm
        md_text = pymupdf4llm.to_markdown(str(path))
        return md_text
    except Exception as exc:
        logger.warning("pymupdf4llm failed for %s: %s, falling back to pymupdf", path, exc)
        try:
            import pymupdf
            doc = pymupdf.open(str(path))
            pages = []
            for page in doc:
                pages.append(page.get_text())
            doc.close()
            return "\n\n".join(pages)
        except Exception as exc2:
            logger.error("pymupdf also failed for %s: %s", path, exc2)
            return ""


def _read_docx(path: Path) -> str:
    try:
        from docx import Document as DocxDocument
        doc = DocxDocument(str(path))
        paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]

        # Also extract tables
        for table in doc.tables:
            rows = []
            for row in table.rows:
                cells = [cell.text.strip() for cell in row.cells]
                rows.append("| " + " | ".join(cells) + " |")
            if rows:
                header = rows[0]
                separator = "| " + " | ".join(["---"] * len(table.rows[0].cells)) + " |"
                paragraphs.append("\n".join([header, separator] + rows[1:]))

        return "\n\n".join(paragraphs)
    except Exception as exc:
        logger.error("python-docx failed for %s: %s", path, exc)
        return ""


def _extract_text(path: Path) -> str:
    """Route to the correct extractor based on file extension."""
    suffix = path.suffix.lower()
    if suffix in (".md", ".txt"):
        return _read_text_file(path)
    elif suffix == ".pdf":
        return _read_pdf_as_markdown(path)
    elif suffix == ".docx":
        return _read_docx(path)
    else:
        logger.warning("Unsupported file type %s for %s, reading as text", suffix, path)
        return _read_text_file(path)


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

def load_single_file(file_path: Path, docs_dir: Path) -> Document | None:
    """Load a single file (any supported type) and return a Document with metadata."""
    if not file_path.exists() or file_path.name.startswith("."):
        return None

    text = _extract_text(file_path)
    if not text.strip():
        return None

    rel = file_path.relative_to(docs_dir)
    metadata = _build_metadata(rel, text)
    return Document(page_content=text, metadata=metadata)


# Keep old name as alias for backwards compatibility
load_single_markdown = load_single_file


def load_document_directory(docs_dir: str | Path) -> list[Document]:
    """
    Recursively load all supported files under *docs_dir* and return Documents
    with rich metadata derived from the file path.
    """
    docs_dir = Path(docs_dir)
    if not docs_dir.exists():
        raise FileNotFoundError(f"Documents directory not found: {docs_dir}")

    documents: list[Document] = []

    for file_path in sorted(docs_dir.rglob("*")):
        if not file_path.is_file():
            continue
        if file_path.name.startswith(".") or file_path.name == "README.md":
            continue
        if file_path.suffix.lower() not in SUPPORTED_EXTENSIONS:
            continue

        doc = load_single_file(file_path, docs_dir)
        if doc is not None:
            documents.append(doc)

    logger.info("Loaded %d documents from %s", len(documents), docs_dir)
    return documents


# Keep old name as alias
load_markdown_directory = load_document_directory
