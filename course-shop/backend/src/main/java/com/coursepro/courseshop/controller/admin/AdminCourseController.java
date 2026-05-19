package com.coursepro.courseshop.controller.admin;

import com.coursepro.courseshop.dto.admin.AdminCourseDetailResponse;
import com.coursepro.courseshop.dto.admin.AdminCourseListItem;
import com.coursepro.courseshop.dto.admin.AdminCourseRequest;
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
@RequestMapping("/api/admin/courses")
@RequiredArgsConstructor
public class AdminCourseController {

    private final AdminCatalogService adminCatalogService;

    @GetMapping
    public List<AdminCourseListItem> list() {
        return adminCatalogService.listCourses();
    }

    @GetMapping("/{id}")
    public AdminCourseDetailResponse get(@PathVariable long id) {
        return adminCatalogService.getCourse(id);
    }

    @PostMapping
    public AdminCourseDetailResponse create(@Valid @RequestBody AdminCourseRequest request) {
        return adminCatalogService.createCourse(request);
    }

    @PutMapping("/{id}")
    public AdminCourseDetailResponse update(@PathVariable long id, @Valid @RequestBody AdminCourseRequest request) {
        return adminCatalogService.updateCourse(id, request);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable long id) {
        adminCatalogService.deleteCourse(id);
    }
}
