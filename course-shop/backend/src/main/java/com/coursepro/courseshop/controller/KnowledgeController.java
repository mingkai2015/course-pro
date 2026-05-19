package com.coursepro.courseshop.controller;

import com.coursepro.courseshop.dto.knowledge.CampusDetailResponse;
import com.coursepro.courseshop.dto.knowledge.CampusSummaryResponse;
import com.coursepro.courseshop.dto.knowledge.ContentModuleItemResponse;
import com.coursepro.courseshop.dto.knowledge.InstructorDetailResponse;
import com.coursepro.courseshop.dto.knowledge.InstructorPublicResponse;
import com.coursepro.courseshop.dto.knowledge.KnowledgePageResponse;
import com.coursepro.courseshop.dto.knowledge.KnowledgePageSummary;
import com.coursepro.courseshop.entity.KnowledgeContentModule;
import com.coursepro.courseshop.enums.ErrorCode;
import com.coursepro.courseshop.exception.BusinessException;
import com.coursepro.courseshop.service.KnowledgePageService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/knowledge")
@RequiredArgsConstructor
public class KnowledgeController {

    private final KnowledgePageService knowledgePageService;

    @GetMapping("/modules")
    public List<ContentModuleItemResponse> listModules() {
        return knowledgePageService.listContentModules();
    }

    @GetMapping("/campuses")
    public List<CampusSummaryResponse> listCampuses() {
        return knowledgePageService.listCampuses();
    }

    @GetMapping("/campuses/{slug}")
    public CampusDetailResponse getCampus(@PathVariable String slug) {
        return knowledgePageService.getCampus(slug);
    }

    @GetMapping("/instructors")
    public List<InstructorPublicResponse> listInstructors() {
        return knowledgePageService.listInstructors();
    }

    @GetMapping("/instructors/{id}")
    public InstructorDetailResponse getInstructor(@PathVariable long id) {
        return knowledgePageService.getInstructor(id);
    }

    @GetMapping("/pages")
    public List<KnowledgePageSummary> listPages(@RequestParam(required = false) String module) {
        if (module == null || module.isBlank()) {
            return knowledgePageService.listPublishedPages();
        }
        if ("CAMPUS".equalsIgnoreCase(module.trim())) {
            throw new BusinessException(ErrorCode.VALIDATION_ERROR);
        }
        KnowledgeContentModule m;
        try {
            m = KnowledgeContentModule.valueOf(module.trim());
        } catch (IllegalArgumentException ex) {
            throw new BusinessException(ErrorCode.VALIDATION_ERROR);
        }
        return knowledgePageService.listPublishedPagesByModule(m);
    }

    @GetMapping("/pages/{slug}")
    public KnowledgePageResponse getPage(@PathVariable String slug) {
        return knowledgePageService.getPublishedPage(slug);
    }
}
