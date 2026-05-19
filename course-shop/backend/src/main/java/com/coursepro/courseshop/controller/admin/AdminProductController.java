package com.coursepro.courseshop.controller.admin;

import com.coursepro.courseshop.dto.admin.AdminProductReplaceRequest;
import com.coursepro.courseshop.dto.admin.AdminProductRequest;
import com.coursepro.courseshop.dto.admin.AdminProductResponse;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/products")
@RequiredArgsConstructor
public class AdminProductController {

    private final AdminCatalogService adminCatalogService;

    @GetMapping
    public List<AdminProductResponse> list(@RequestParam(required = false) Long courseId) {
        return adminCatalogService.listProducts(courseId);
    }

    @GetMapping("/{id}")
    public AdminProductResponse get(@PathVariable long id) {
        return adminCatalogService.getProduct(id);
    }

    @PostMapping
    public AdminProductResponse create(@Valid @RequestBody AdminProductRequest request) {
        return adminCatalogService.createProduct(request);
    }

    @PutMapping("/{id}")
    public AdminProductResponse update(@PathVariable long id, @Valid @RequestBody AdminProductReplaceRequest request) {
        return adminCatalogService.updateProduct(id, request);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable long id) {
        adminCatalogService.deleteProduct(id);
    }
}
