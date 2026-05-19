package com.coursepro.courseshop.controller.admin;

import com.coursepro.courseshop.dto.admin.AdminDocumentChunkDto;
import com.coursepro.courseshop.dto.admin.AdminDocumentListItem;
import com.coursepro.courseshop.service.AdminDocumentService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/admin/documents")
@RequiredArgsConstructor
public class AdminDocumentController {

    private final AdminDocumentService adminDocumentService;

    @GetMapping
    public Page<AdminDocumentListItem> list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String category) {
        return adminDocumentService.listDocuments(page, size, category);
    }

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public List<AdminDocumentListItem> upload(
            @RequestParam("files") MultipartFile[] files,
            @RequestParam(defaultValue = "general") String category) {
        return adminDocumentService.uploadDocuments(files, category);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        adminDocumentService.deleteDocument(id);
    }

    @PostMapping("/reindex-all")
    public void reindexAll() {
        adminDocumentService.reindexAll();
    }

    @PostMapping("/{id}/reindex")
    public void reindex(@PathVariable Long id) {
        adminDocumentService.reindexDocument(id);
    }

    @GetMapping("/{id}/chunks")
    public Page<AdminDocumentChunkDto> chunks(
            @PathVariable Long id,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) {
        return adminDocumentService.listChunks(id, page, size);
    }
}
