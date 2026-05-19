package com.coursepro.courseshop.service;

import com.coursepro.courseshop.config.DocsProperties;
import com.coursepro.courseshop.dto.admin.AdminDocumentChunkDto;
import com.coursepro.courseshop.dto.admin.AdminDocumentListItem;
import com.coursepro.courseshop.entity.OutboxEvent;
import com.coursepro.courseshop.entity.ai.AiDocument;
import com.coursepro.courseshop.enums.ErrorCode;
import com.coursepro.courseshop.exception.BusinessException;
import com.coursepro.courseshop.repository.OutboxEventRepository;
import com.coursepro.courseshop.repository.ai.AiDocumentChunkRepository;
import com.coursepro.courseshop.repository.ai.AiDocumentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * 文档管理服务。
 *
 * <p>索引触发改用 Transactional Outbox 模式：
 * <pre>
 *   uploadDocuments()  ──事务──►  ai.document 记录
 *                                 outbox_event 记录（PENDING）
 *                       ←──提交──  原子落库
 *
 *   OutboxWorker @Scheduled  ──►  读 outbox_event（SKIP LOCKED）
 *                                 调 HelperClient.indexFile()
 *                                 失败 → 指数退避重试（最多 5 次）
 * </pre>
 *
 * <p>相比之前的 {@code @Async}：app 重启或 helper 宕机时任务不丢失，失败自动重试。
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AdminDocumentService {

    private final AiDocumentRepository aiDocumentRepository;
    private final AiDocumentChunkRepository aiDocumentChunkRepository;
    private final OutboxEventRepository outboxEventRepository;
    private final DocsProperties docsProperties;

    @Transactional(readOnly = true)
    public Page<AdminDocumentListItem> listDocuments(int page, int size, String category) {
        PageRequest pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "uploadedAt"));
        Page<AiDocument> docs = StringUtils.hasText(category)
                ? aiDocumentRepository.findAllByCategory(category, pageable)
                : aiDocumentRepository.findAll(pageable);
        return docs.map(this::toListItem);
    }

    /**
     * 上传一批文件。每个文件：
     * <ol>
     *   <li>写文件到磁盘</li>
     *   <li>在同一事务内写 ai.document + outbox_event（原子）</li>
     * </ol>
     * 文件落盘在事务外；若落盘失败，则不写 outbox，文档标记为 error。
     */
    public List<AdminDocumentListItem> uploadDocuments(MultipartFile[] files, String category) {
        String cat = StringUtils.hasText(category) ? category.trim() : "general";
        List<AdminDocumentListItem> results = new ArrayList<>();

        for (MultipartFile file : files) {
            String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "unknown";
            String ext = "";
            int dotIdx = originalName.lastIndexOf('.');
            if (dotIdx >= 0) ext = originalName.substring(dotIdx);
            String storedFilename = UUID.randomUUID() + ext;

            // Step 1: 写磁盘（事务外，避免长事务持锁）
            try {
                Path dir = Paths.get(docsProperties.getBasePath(), cat);
                Files.createDirectories(dir);
                file.transferTo(dir.resolve(storedFilename).toFile());
            } catch (IOException e) {
                log.error("Failed to write file {} to disk: {}", storedFilename, e.getMessage());
                // 落盘失败：写一条 error 记录但不入 outbox
                AiDocument errorDoc = saveDocumentRecord(storedFilename, originalName, cat, file.getSize(), "error");
                results.add(toListItem(errorDoc));
                continue;
            }

            // Step 2: 原子写 ai.document + outbox_event
            AiDocument doc = saveDocumentWithOutbox(storedFilename, originalName, cat, file.getSize());
            results.add(toListItem(doc));
        }

        return results;
    }

    /** ai.document + outbox_event 原子提交（核心保证）*/
    @Transactional
    protected AiDocument saveDocumentWithOutbox(String filename, String originalName, String category, long fileSize) {
        AiDocument doc = saveDocumentRecord(filename, originalName, category, fileSize, "uploaded");
        outboxEventRepository.save(OutboxEvent.documentIndex(filename, doc.getId()));
        return doc;
    }

    private AiDocument saveDocumentRecord(String filename, String originalName, String category, long fileSize, String status) {
        return aiDocumentRepository.save(AiDocument.builder()
                .filename(filename)
                .originalName(originalName)
                .category(category)
                .fileSize((int) fileSize)
                .status(status)
                .uploadedAt(OffsetDateTime.now(ZoneOffset.UTC))
                .build());
    }

    @Transactional
    public void deleteDocument(Long id) {
        AiDocument doc = aiDocumentRepository.findById(id)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
        aiDocumentRepository.delete(doc);
        // 向量删除通过 Outbox 异步执行，与删除 DB 记录原子提交
        outboxEventRepository.save(OutboxEvent.vectorDelete(id));
    }

    @Transactional
    public void reindexAll() {
        outboxEventRepository.save(OutboxEvent.documentIndexAll(true));
    }

    @Transactional
    public void reindexDocument(Long id) {
        AiDocument doc = aiDocumentRepository.findById(id)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
        outboxEventRepository.save(OutboxEvent.documentIndex(doc.getFilename(), doc.getId()));
    }

    @Transactional(readOnly = true)
    public Page<AdminDocumentChunkDto> listChunks(Long docId, int page, int size) {
        if (!aiDocumentRepository.existsById(docId)) {
            throw new BusinessException(ErrorCode.NOT_FOUND);
        }
        return aiDocumentChunkRepository
                .findAllByDocumentIdOrderByChunkIndex(docId, PageRequest.of(page, size))
                .map(c -> new AdminDocumentChunkDto(
                        c.getId(), c.getChunkIndex(), c.getVectorId(),
                        c.getContent(), c.getHeaderPath(), c.getChunkType(), c.getTokenCount()));
    }

    private AdminDocumentListItem toListItem(AiDocument doc) {
        return new AdminDocumentListItem(
                doc.getId(), doc.getFilename(), doc.getOriginalName(),
                doc.getCategory(), doc.getFileSize(), doc.getStatus(),
                doc.getUploadedAt() != null ? doc.getUploadedAt().toInstant() : null);
    }
}
