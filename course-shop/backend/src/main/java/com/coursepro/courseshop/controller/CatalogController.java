package com.coursepro.courseshop.controller;

import com.coursepro.courseshop.dto.catalog.CourseDetailResponse;
import com.coursepro.courseshop.dto.catalog.CourseSummaryResponse;
import com.coursepro.courseshop.service.CatalogService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/catalog")
@RequiredArgsConstructor
public class CatalogController {

    private final CatalogService catalogService;

    @GetMapping("/courses")
    public List<CourseSummaryResponse> listCourses() {
        return catalogService.listCourses();
    }

    @GetMapping("/courses/{id}")
    public CourseDetailResponse courseDetail(@PathVariable Long id) {
        return catalogService.getCourse(id);
    }
}
