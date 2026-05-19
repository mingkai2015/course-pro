package com.coursepro.courseshop.controller.admin;

import com.coursepro.courseshop.dto.admin.AdminInstructorRequest;
import com.coursepro.courseshop.dto.admin.AdminInstructorResponse;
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
@RequestMapping("/api/admin/instructors")
@RequiredArgsConstructor
public class AdminInstructorController {

    private final AdminCatalogService adminCatalogService;

    @GetMapping
    public List<AdminInstructorResponse> list() {
        return adminCatalogService.listInstructors();
    }

    @PostMapping
    public AdminInstructorResponse create(@Valid @RequestBody AdminInstructorRequest request) {
        return adminCatalogService.createInstructor(request);
    }

    @PutMapping("/{id}")
    public AdminInstructorResponse update(@PathVariable long id, @Valid @RequestBody AdminInstructorRequest request) {
        return adminCatalogService.updateInstructor(id, request);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable long id) {
        adminCatalogService.deleteInstructor(id);
    }
}
