package com.coursepro.courseshop.service;

import com.coursepro.courseshop.dto.knowledge.CampusDetailResponse;
import com.coursepro.courseshop.dto.knowledge.CampusSummaryResponse;
import com.coursepro.courseshop.dto.knowledge.ContentModuleItemResponse;
import com.coursepro.courseshop.dto.knowledge.InstructorDetailResponse;
import com.coursepro.courseshop.dto.knowledge.InstructorPublicResponse;
import com.coursepro.courseshop.dto.knowledge.KnowledgePageResponse;
import com.coursepro.courseshop.dto.knowledge.KnowledgePageSummary;
import com.coursepro.courseshop.entity.Campus;
import com.coursepro.courseshop.entity.Instructor;
import com.coursepro.courseshop.entity.KnowledgeContentModule;
import com.coursepro.courseshop.entity.KnowledgePage;
import com.coursepro.courseshop.entity.KnowledgePage.Visibility;
import com.coursepro.courseshop.enums.ErrorCode;
import com.coursepro.courseshop.exception.BusinessException;
import com.coursepro.courseshop.repository.CampusRepository;
import com.coursepro.courseshop.repository.InstructorRepository;
import com.coursepro.courseshop.repository.KnowledgePageRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class KnowledgePageService {

    private static final List<Visibility> PUBLISHED_VISIBILITIES = List.of(Visibility.PUBLIC, Visibility.AUTHENTICATED_GENERAL);

    private final KnowledgePageRepository knowledgePageRepository;
    private final CampusRepository campusRepository;
    private final InstructorRepository instructorRepository;

    @Transactional(readOnly = true)
    public List<ContentModuleItemResponse> listContentModules() {
        List<ContentModuleItemResponse> items = new ArrayList<>();

        long campusCount = campusRepository.count();
        if (campusCount > 0) {
            items.add(new ContentModuleItemResponse("CAMPUS", "Campus information", "CAMPUSES", campusCount));
        }

        long instructorCount = instructorRepository.count();
        long facultyArticleCount = knowledgePageRepository.countByVisibilityInAndContentModule(
                PUBLISHED_VISIBILITIES, KnowledgeContentModule.FACULTY);
        if (instructorCount > 0 || facultyArticleCount > 0) {
            items.add(new ContentModuleItemResponse(
                    "FACULTY", "Faculty", "FACULTY", instructorCount + facultyArticleCount));
        }

        for (KnowledgeContentModule m : KnowledgeContentModule.values()) {
            if (m == KnowledgeContentModule.GENERAL || m == KnowledgeContentModule.FACULTY) {
                continue;
            }
            long c = knowledgePageRepository.countByVisibilityInAndContentModule(PUBLISHED_VISIBILITIES, m);
            if (c > 0) {
                items.add(new ContentModuleItemResponse(m.name(), moduleLabel(m), "PAGES", c));
            }
        }

        return items;
    }

    private static String moduleLabel(KnowledgeContentModule m) {
        return switch (m) {
            case INSTITUTION_BRAND -> "Institution brand";
            case COURSE_CATALOG -> "Course catalog";
            case PRICING_PAYMENT -> "Pricing & payment";
            case TEACHING_OPS -> "Teaching operations";
            case HOME_SCHOOL_COMMS -> "Home-school communication";
            case ONTARIO_EDU -> "Ontario education";
            case SUCCESS_STORIES -> "Success stories";
            case SAFETY_COMPLIANCE -> "Safety & compliance";
            case INDUSTRY_RESEARCH -> "Industry research";
            case GENERAL, FACULTY -> m.name();
        };
    }

    @Transactional(readOnly = true)
    public List<CampusSummaryResponse> listCampuses() {
        return campusRepository.findAllByOrderBySortOrderAscIdAsc().stream()
                .map(c -> new CampusSummaryResponse(c.getId(), c.getSlug(), c.getDisplayName(), c.getSortOrder()))
                .toList();
    }

    @Transactional(readOnly = true)
    public CampusDetailResponse getCampus(String slug) {
        Campus c = campusRepository.findBySlug(slug).orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
        return new CampusDetailResponse(
                c.getId(), c.getSlug(), c.getDisplayName(), c.getContent(), c.getSortOrder());
    }

    @Transactional(readOnly = true)
    public List<InstructorPublicResponse> listInstructors() {
        return instructorRepository.findAllByOrderByIdAsc().stream()
                .map(this::toInstructorBrief)
                .toList();
    }

    @Transactional(readOnly = true)
    public InstructorDetailResponse getInstructor(long id) {
        Instructor i = instructorRepository.findById(id).orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
        return new InstructorDetailResponse(i.getId(), i.getName(), i.getBio() != null ? i.getBio() : "");
    }

    private InstructorPublicResponse toInstructorBrief(Instructor i) {
        String bio = i.getBio();
        String preview = "";
        if (bio != null && !bio.isBlank()) {
            int cap = Math.min(bio.length(), 500);
            preview = bio.substring(0, cap) + (bio.length() > cap ? "…" : "");
        }
        return new InstructorPublicResponse(i.getId(), i.getName(), preview);
    }

    @Transactional(readOnly = true)
    public List<KnowledgePageSummary> listPublishedPages() {
        return knowledgePageRepository.findByVisibilityInOrderByPublishedAtDesc(PUBLISHED_VISIBILITIES).stream()
                .map(this::toSummary)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<KnowledgePageSummary> listPublishedPagesByModule(KnowledgeContentModule module) {
        return knowledgePageRepository
                .findByVisibilityInAndContentModuleOrderByTitleAsc(PUBLISHED_VISIBILITIES, module).stream()
                .map(this::toSummary)
                .toList();
    }

    @Transactional(readOnly = true)
    public KnowledgePageResponse getPublishedPage(String slug) {
        KnowledgePage page = knowledgePageRepository.findBySlugAndVisibilityIn(slug, PUBLISHED_VISIBILITIES)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
        return toResponse(page);
    }

    private KnowledgePageSummary toSummary(KnowledgePage page) {
        return new KnowledgePageSummary(
                page.getId(),
                page.getSlug(),
                page.getTitle(),
                page.getVisibility().name(),
                page.getContentVersion(),
                page.getPublishedAt() != null ? page.getPublishedAt().toString() : null,
                page.getContentModule() != null ? page.getContentModule().name() : KnowledgeContentModule.GENERAL.name()
        );
    }

    private KnowledgePageResponse toResponse(KnowledgePage page) {
        return new KnowledgePageResponse(
                page.getId(),
                page.getSlug(),
                page.getTitle(),
                page.getContent(),
                page.getVisibility().name(),
                page.getContentVersion(),
                page.getPublishedAt() != null ? page.getPublishedAt().toString() : null,
                page.getContentModule() != null ? page.getContentModule().name() : KnowledgeContentModule.GENERAL.name()
        );
    }
}
