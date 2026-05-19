package com.coursepro.courseshop.controller.admin;

import com.coursepro.courseshop.dto.admin.AdminCohortCreateBody;
import com.coursepro.courseshop.dto.admin.AdminCohortReplaceRequest;
import com.coursepro.courseshop.dto.admin.AdminCohortRequest;
import com.coursepro.courseshop.dto.admin.AdminCohortResponse;
import com.coursepro.courseshop.enums.ErrorCode;
import com.coursepro.courseshop.exception.BusinessException;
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
@RequestMapping("/api/admin/products/{productId}/cohorts")
@RequiredArgsConstructor
public class AdminCohortController {

    private final AdminCatalogService adminCatalogService;

    @GetMapping
    public List<AdminCohortResponse> list(@PathVariable long productId) {
        return adminCatalogService.listCohortsForProduct(productId);
    }

    @PostMapping
    public AdminCohortResponse create(@PathVariable long productId, @Valid @RequestBody AdminCohortCreateBody body) {
        var req = new AdminCohortRequest(productId, body.name(), body.startsAt(), body.endsAt(), body.seatTotal());
        return adminCatalogService.createCohort(req);
    }

    @PutMapping("/{cohortId}")
    public AdminCohortResponse update(
            @PathVariable long productId,
            @PathVariable long cohortId,
            @Valid @RequestBody AdminCohortReplaceRequest request) {
        var cohorts = adminCatalogService.listCohortsForProduct(productId);
        if (cohorts.stream().noneMatch(c -> c.id() == cohortId)) {
            throw new BusinessException(ErrorCode.NOT_FOUND);
        }
        return adminCatalogService.updateCohort(cohortId, request);
    }

    @DeleteMapping("/{cohortId}")
    public void delete(@PathVariable long productId, @PathVariable long cohortId) {
        var cohorts = adminCatalogService.listCohortsForProduct(productId);
        if (cohorts.stream().noneMatch(c -> c.id() == cohortId)) {
            throw new BusinessException(ErrorCode.NOT_FOUND);
        }
        adminCatalogService.deleteCohort(cohortId);
    }
}
