package com.coursepro.courseshop.controller.admin;

import com.coursepro.courseshop.dto.admin.AdminKnowledgePageCreateRequest;
import com.coursepro.courseshop.dto.admin.AdminKnowledgePageDetailResponse;
import com.coursepro.courseshop.dto.admin.AdminKnowledgePageListItem;
import com.coursepro.courseshop.dto.admin.AdminKnowledgePageUpdateRequest;
import com.coursepro.courseshop.service.admin.AdminContentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/knowledge-pages")
@RequiredArgsConstructor
public class AdminKnowledgePageController {

    private final AdminContentService adminContentService;

    @GetMapping
    public List<AdminKnowledgePageListItem> list() {
        return adminContentService.listKnowledgePages();
    }

    @GetMapping("/{id}")
    public AdminKnowledgePageDetailResponse get(@PathVariable long id) {
        return adminContentService.getKnowledgePage(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AdminKnowledgePageDetailResponse create(@Valid @RequestBody AdminKnowledgePageCreateRequest request) {
        return adminContentService.createKnowledgePage(request);
    }

    @PutMapping("/{id}")
    public AdminKnowledgePageDetailResponse update(
            @PathVariable long id,
            @Valid @RequestBody AdminKnowledgePageUpdateRequest request) {
        return adminContentService.updateKnowledgePage(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable long id) {
        adminContentService.deleteKnowledgePage(id);
    }
}
