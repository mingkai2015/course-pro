package com.coursepro.courseshop.controller.admin;

import com.coursepro.courseshop.dto.admin.AdminCategoryRequest;
import com.coursepro.courseshop.dto.admin.AdminCategoryResponse;
import com.coursepro.courseshop.service.admin.AdminCatalogService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/categories")
@RequiredArgsConstructor
public class AdminCategoryController {

    private final AdminCatalogService adminCatalogService;

    @GetMapping
    public List<AdminCategoryResponse> list() {
        return adminCatalogService.listCategories();
    }

    @PostMapping
    public AdminCategoryResponse create(@Valid @RequestBody AdminCategoryRequest request) {
        return adminCatalogService.createCategory(request);
    }

    @PutMapping("/{id}")
    public AdminCategoryResponse update(@PathVariable long id, @Valid @RequestBody AdminCategoryRequest request) {
        return adminCatalogService.updateCategory(id, request);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable long id) {
        adminCatalogService.deleteCategory(id);
    }
}
