package com.coursepro.courseshop.controller.admin;

import com.coursepro.courseshop.dto.admin.AdminCampusRequest;
import com.coursepro.courseshop.dto.admin.AdminCampusResponse;
import com.coursepro.courseshop.service.admin.AdminContentService;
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
@RequestMapping("/api/admin/campuses")
@RequiredArgsConstructor
public class AdminCampusController {

    private final AdminContentService adminContentService;

    @GetMapping
    public List<AdminCampusResponse> list() {
        return adminContentService.listCampuses();
    }

    @GetMapping("/{id}")
    public AdminCampusResponse get(@PathVariable long id) {
        return adminContentService.getCampus(id);
    }

    @PostMapping
    public AdminCampusResponse create(@Valid @RequestBody AdminCampusRequest request) {
        return adminContentService.createCampus(request);
    }

    @PutMapping("/{id}")
    public AdminCampusResponse update(@PathVariable long id, @Valid @RequestBody AdminCampusRequest request) {
        return adminContentService.updateCampus(id, request);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable long id) {
        adminContentService.deleteCampus(id);
    }
}
