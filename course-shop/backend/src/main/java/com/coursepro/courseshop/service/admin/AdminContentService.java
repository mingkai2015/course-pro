package com.coursepro.courseshop.service.admin;

import com.coursepro.courseshop.dto.admin.AdminCampusRequest;
import com.coursepro.courseshop.dto.admin.AdminCampusResponse;
import com.coursepro.courseshop.dto.admin.AdminKnowledgePageCreateRequest;
import com.coursepro.courseshop.dto.admin.AdminKnowledgePageDetailResponse;
import com.coursepro.courseshop.dto.admin.AdminKnowledgePageListItem;
import com.coursepro.courseshop.dto.admin.AdminKnowledgePageUpdateRequest;
import com.coursepro.courseshop.entity.Campus;
import com.coursepro.courseshop.entity.KnowledgeContentModule;
import com.coursepro.courseshop.entity.KnowledgePage;
import com.coursepro.courseshop.entity.KnowledgePage.Visibility;
import com.coursepro.courseshop.enums.ErrorCode;
import com.coursepro.courseshop.exception.BusinessException;
import com.coursepro.courseshop.repository.CampusRepository;
import com.coursepro.courseshop.repository.KnowledgePageRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AdminContentService {

    private final CampusRepository campusRepository;
    private final KnowledgePageRepository knowledgePageRepository;

    // ---- Campus ----

    @Transactional(readOnly = true)
    public List<AdminCampusResponse> listCampuses() {
        return campusRepository.findAllByOrderBySortOrderAscIdAsc().stream()
                .map(this::toCampusResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public AdminCampusResponse getCampus(long id) {
        Campus c = campusRepository.findById(id).orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
        return toCampusResponse(c);
    }

    @Transactional
    public AdminCampusResponse createCampus(AdminCampusRequest req) {
        Instant now = Instant.now();
        if (campusRepository.findBySlug(req.slug().trim()).isPresent()) {
            throw new BusinessException(ErrorCode.VALIDATION_ERROR);
        }
        Campus c = Campus.builder()
                .slug(req.slug().trim())
                .displayName(req.displayName().trim())
                .content(req.content())
                .sortOrder(req.sortOrder())
                .createdAt(now)
                .updatedAt(now)
                .build();
        return toCampusResponse(campusRepository.save(c));
    }

    @Transactional
    public AdminCampusResponse updateCampus(long id, AdminCampusRequest req) {
        Campus c = campusRepository.findById(id).orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
        String slug = req.slug().trim();
        campusRepository.findBySlug(slug).ifPresent(other -> {
            if (!other.getId().equals(id)) {
                throw new BusinessException(ErrorCode.VALIDATION_ERROR);
            }
        });
        c.setSlug(slug);
        c.setDisplayName(req.displayName().trim());
        c.setContent(req.content());
        c.setSortOrder(req.sortOrder());
        c.setUpdatedAt(Instant.now());
        return toCampusResponse(c);
    }

    @Transactional
    public void deleteCampus(long id) {
        campusRepository.deleteById(id);
    }

    private AdminCampusResponse toCampusResponse(Campus c) {
        return new AdminCampusResponse(c.getId(), c.getSlug(), c.getDisplayName(), c.getContent(), c.getSortOrder());
    }

    // ---- Knowledge pages ----

    @Transactional(readOnly = true)
    public List<AdminKnowledgePageListItem> listKnowledgePages() {
        return knowledgePageRepository.findAllByOrderByUpdatedAtDesc().stream()
                .map(k -> new AdminKnowledgePageListItem(
                        k.getId(),
                        k.getSlug(),
                        k.getTitle(),
                        k.getVisibility().name(),
                        k.getContentModule().name(),
                        k.getContentVersion(),
                        k.getUpdatedAt().toString()))
                .toList();
    }

    @Transactional(readOnly = true)
    public AdminKnowledgePageDetailResponse getKnowledgePage(long id) {
        KnowledgePage k = knowledgePageRepository.findById(id).orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
        return toKnowledgeDetail(k);
    }

    @Transactional
    public AdminKnowledgePageDetailResponse createKnowledgePage(AdminKnowledgePageCreateRequest req) {
        String slug = req.slug().trim();
        if (knowledgePageRepository.findBySlug(slug).isPresent()) {
            throw new BusinessException(ErrorCode.VALIDATION_ERROR, "Slug already exists");
        }
        Visibility vis;
        try {
            vis = Visibility.valueOf(req.visibility().trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new BusinessException(ErrorCode.VALIDATION_ERROR);
        }
        KnowledgeContentModule mod;
        try {
            mod = KnowledgeContentModule.valueOf(req.contentModule().trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new BusinessException(ErrorCode.VALIDATION_ERROR);
        }
        Instant now = Instant.now();
        KnowledgePage k = KnowledgePage.builder()
                .slug(slug)
                .title(req.title().trim())
                .content(req.content())
                .visibility(vis)
                .contentModule(mod)
                .contentVersion(1)
                .createdAt(now)
                .updatedAt(now)
                .build();
        if (vis == Visibility.PUBLIC || vis == Visibility.AUTHENTICATED_GENERAL) {
            k.setPublishedAt(now);
        }
        return toKnowledgeDetail(knowledgePageRepository.save(k));
    }

    @Transactional
    public void deleteKnowledgePage(long id) {
        knowledgePageRepository.findById(id).orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
        knowledgePageRepository.deleteById(id);
    }

    @Transactional
    public AdminKnowledgePageDetailResponse updateKnowledgePage(long id, AdminKnowledgePageUpdateRequest req) {
        KnowledgePage k = knowledgePageRepository.findById(id).orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
        Visibility vis;
        try {
            vis = Visibility.valueOf(req.visibility().trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new BusinessException(ErrorCode.VALIDATION_ERROR);
        }
        KnowledgeContentModule mod;
        try {
            mod = KnowledgeContentModule.valueOf(req.contentModule().trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new BusinessException(ErrorCode.VALIDATION_ERROR);
        }
        k.setTitle(req.title().trim());
        k.setContent(req.content());
        k.setVisibility(vis);
        k.setContentModule(mod);
        k.setContentVersion(k.getContentVersion() + 1);
        k.setUpdatedAt(Instant.now());
        if (vis == Visibility.PUBLIC || vis == Visibility.AUTHENTICATED_GENERAL) {
            if (k.getPublishedAt() == null) {
                k.setPublishedAt(Instant.now());
            }
        }
        return toKnowledgeDetail(k);
    }

    private AdminKnowledgePageDetailResponse toKnowledgeDetail(KnowledgePage k) {
        return new AdminKnowledgePageDetailResponse(
                k.getId(),
                k.getSlug(),
                k.getTitle(),
                k.getContent(),
                k.getVisibility().name(),
                k.getContentModule().name(),
                k.getContentVersion(),
                k.getPublishedAt() != null ? k.getPublishedAt().toString() : null,
                k.getUpdatedAt().toString());
    }
}
