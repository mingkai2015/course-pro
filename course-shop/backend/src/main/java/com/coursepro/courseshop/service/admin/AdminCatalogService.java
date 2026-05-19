package com.coursepro.courseshop.service.admin;

import com.coursepro.courseshop.dto.admin.AdminCategoryRequest;
import com.coursepro.courseshop.dto.admin.AdminCategoryResponse;
import com.coursepro.courseshop.dto.admin.AdminCohortReplaceRequest;
import com.coursepro.courseshop.dto.admin.AdminCohortRequest;
import com.coursepro.courseshop.dto.admin.AdminCohortResponse;
import com.coursepro.courseshop.dto.admin.AdminCourseDetailResponse;
import com.coursepro.courseshop.dto.admin.AdminCourseListItem;
import com.coursepro.courseshop.dto.admin.AdminCourseRequest;
import com.coursepro.courseshop.dto.admin.AdminInstructorRequest;
import com.coursepro.courseshop.dto.admin.AdminInstructorResponse;
import com.coursepro.courseshop.dto.admin.AdminProductReplaceRequest;
import com.coursepro.courseshop.dto.admin.AdminProductRequest;
import com.coursepro.courseshop.dto.admin.AdminProductResponse;
import com.coursepro.courseshop.entity.Cohort;
import com.coursepro.courseshop.entity.Course;
import com.coursepro.courseshop.entity.CourseCategory;
import com.coursepro.courseshop.entity.CourseProduct;
import com.coursepro.courseshop.entity.Instructor;
import com.coursepro.courseshop.enums.ErrorCode;
import com.coursepro.courseshop.enums.MajorSubject;
import com.coursepro.courseshop.exception.BusinessException;
import com.coursepro.courseshop.repository.CohortRepository;
import com.coursepro.courseshop.repository.CourseCategoryRepository;
import com.coursepro.courseshop.repository.CourseProductRepository;
import com.coursepro.courseshop.repository.CourseRepository;
import com.coursepro.courseshop.repository.EnrollmentRepository;
import com.coursepro.courseshop.repository.InstructorRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AdminCatalogService {

    private static final String DEFAULT_CURRENCY = "CAD";

    private final InstructorRepository instructorRepository;
    private final CourseCategoryRepository courseCategoryRepository;
    private final CourseRepository courseRepository;
    private final CourseProductRepository courseProductRepository;
    private final CohortRepository cohortRepository;
    private final EnrollmentRepository enrollmentRepository;

    // ---------- Instructors ----------

    @Transactional(readOnly = true)
    public List<AdminInstructorResponse> listInstructors() {
        return instructorRepository.findAllByOrderByIdAsc().stream().map(this::toInstructorResponse).toList();
    }

    @Transactional
    public AdminInstructorResponse createInstructor(AdminInstructorRequest req) {
        Instructor entity = Instructor.builder()
                .name(req.name().trim())
                .bio(req.bio() != null ? req.bio() : null)
                .avatarUrl(req.avatarUrl() != null ? req.avatarUrl() : null)
                .build();
        return toInstructorResponse(instructorRepository.save(entity));
    }

    @Transactional
    public AdminInstructorResponse updateInstructor(long id, AdminInstructorRequest req) {
        Instructor entity = instructorRepository.findById(id).orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
        entity.setName(req.name().trim());
        entity.setBio(req.bio());
        entity.setAvatarUrl(req.avatarUrl());
        return toInstructorResponse(entity);
    }

    @Transactional
    public void deleteInstructor(long id) {
        if (courseRepository.countByInstructor_Id(id) > 0) {
            throw new BusinessException(ErrorCode.RESOURCE_IN_USE);
        }
        instructorRepository.deleteById(id);
    }

    private AdminInstructorResponse toInstructorResponse(Instructor i) {
        return new AdminInstructorResponse(i.getId(), i.getName(), i.getBio() != null ? i.getBio() : "", i.getAvatarUrl());
    }

    // ---------- Categories ----------

    @Transactional(readOnly = true)
    public List<AdminCategoryResponse> listCategories() {
        return courseCategoryRepository.findAll().stream()
                .map(c -> new AdminCategoryResponse(
                        c.getId(),
                        c.getName(),
                        c.getSlug(),
                        c.getParent() != null ? c.getParent().getId() : null,
                        c.getSortOrder()))
                .sorted(java.util.Comparator.comparingLong(AdminCategoryResponse::id))
                .toList();
    }

    @Transactional
    public AdminCategoryResponse createCategory(AdminCategoryRequest req) {
        CourseCategory entity = new CourseCategory();
        applyCategory(entity, req);
        return toCategoryResponse(courseCategoryRepository.save(entity));
    }

    @Transactional
    public AdminCategoryResponse updateCategory(long id, AdminCategoryRequest req) {
        CourseCategory entity = courseCategoryRepository.findById(id).orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
        if (req.parentId() != null && req.parentId().equals(id)) {
            throw new BusinessException(ErrorCode.VALIDATION_ERROR);
        }
        applyCategory(entity, req);
        return toCategoryResponse(entity);
    }

    private void applyCategory(CourseCategory entity, AdminCategoryRequest req) {
        entity.setName(req.name().trim());
        entity.setSlug(req.slug() != null && !req.slug().isBlank() ? req.slug().trim() : null);
        entity.setSortOrder(req.sortOrder());
        if (req.parentId() == null) {
            entity.setParent(null);
        } else {
            CourseCategory parent = courseCategoryRepository.findById(req.parentId())
                    .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
            entity.setParent(parent);
        }
    }

    @Transactional
    public void deleteCategory(long id) {
        if (courseRepository.countByCategory_Id(id) > 0 || courseCategoryRepository.countByParent_Id(id) > 0) {
            throw new BusinessException(ErrorCode.RESOURCE_IN_USE);
        }
        courseCategoryRepository.deleteById(id);
    }

    private AdminCategoryResponse toCategoryResponse(CourseCategory c) {
        return new AdminCategoryResponse(
                c.getId(),
                c.getName(),
                c.getSlug(),
                c.getParent() != null ? c.getParent().getId() : null,
                c.getSortOrder());
    }

    // ---------- Courses ----------

    @Transactional(readOnly = true)
    public List<AdminCourseListItem> listCourses() {
        return courseRepository.findAllForAdmin().stream().map(this::toCourseListItem).toList();
    }

    @Transactional(readOnly = true)
    public AdminCourseDetailResponse getCourse(long id) {
        Course course = courseRepository.findById(id).orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
        List<AdminProductResponse> products = courseProductRepository.findAllByCourseIdOrderByIdAsc(id).stream()
                .map(this::toProductResponse)
                .toList();
        return toCourseDetail(course, products);
    }

    @Transactional
    public AdminCourseDetailResponse createCourse(AdminCourseRequest req) {
        Instant now = Instant.now();
        Course course = Course.builder()
                .category(resolveCategory(req.categoryId()))
                .instructor(resolveInstructor(req.instructorId()))
                .title(req.title().trim())
                .subtitle(req.subtitle())
                .description(req.description())
                .coverImageUrl(req.coverImageUrl())
                .difficulty(req.difficulty())
                .durationHours(req.durationHours())
                .majorSubject(resolveMajorSubject(req.majorSubject()))
                .status(req.status().trim().toUpperCase())
                .createdAt(now)
                .build();
        course = courseRepository.save(course);
        return toCourseDetail(course, List.of());
    }

    @Transactional
    public AdminCourseDetailResponse updateCourse(long id, AdminCourseRequest req) {
        Course course = courseRepository.findById(id).orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
        course.setCategory(resolveCategory(req.categoryId()));
        course.setInstructor(resolveInstructor(req.instructorId()));
        course.setTitle(req.title().trim());
        course.setSubtitle(req.subtitle());
        course.setDescription(req.description());
        course.setCoverImageUrl(req.coverImageUrl());
        course.setDifficulty(req.difficulty());
        course.setDurationHours(req.durationHours());
        course.setMajorSubject(resolveMajorSubject(req.majorSubject()));
        course.setStatus(req.status().trim().toUpperCase());
        List<AdminProductResponse> products = courseProductRepository.findAllByCourseIdOrderByIdAsc(id).stream()
                .map(this::toProductResponse)
                .toList();
        return toCourseDetail(course, products);
    }

    @Transactional
    public void deleteCourse(long id) {
        if (courseProductRepository.countByCourse_Id(id) > 0) {
            throw new BusinessException(ErrorCode.RESOURCE_IN_USE);
        }
        courseRepository.deleteById(id);
    }

    private CourseCategory resolveCategory(Long id) {
        if (id == null) {
            return null;
        }
        return courseCategoryRepository.findById(id).orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
    }

    private Instructor resolveInstructor(Long id) {
        if (id == null) {
            return null;
        }
        return instructorRepository.findById(id).orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
    }

    private MajorSubject resolveMajorSubject(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        try {
            return MajorSubject.valueOf(raw.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new BusinessException(ErrorCode.VALIDATION_ERROR, "Invalid majorSubject (use MATH, ENGLISH, SCIENCE, HISTORY, FRENCH, COMPUTER)");
        }
    }

    private AdminCourseListItem toCourseListItem(Course c) {
        MajorSubject major = c.getMajorSubject();
        return new AdminCourseListItem(
                c.getId(),
                c.getTitle(),
                c.getStatus(),
                c.getCategory() != null ? c.getCategory().getId() : null,
                c.getCategory() != null ? c.getCategory().getName() : null,
                major != null ? major.name() : null,
                major != null ? major.displayName() : null,
                c.getInstructor() != null ? c.getInstructor().getId() : null,
                c.getInstructor() != null ? c.getInstructor().getName() : null);
    }

    private AdminCourseDetailResponse toCourseDetail(Course c, List<AdminProductResponse> products) {
        MajorSubject major = c.getMajorSubject();
        return new AdminCourseDetailResponse(
                c.getId(),
                c.getCategory() != null ? c.getCategory().getId() : null,
                c.getCategory() != null ? c.getCategory().getName() : null,
                major != null ? major.name() : null,
                major != null ? major.displayName() : null,
                c.getInstructor() != null ? c.getInstructor().getId() : null,
                c.getInstructor() != null ? c.getInstructor().getName() : null,
                c.getTitle(),
                c.getSubtitle(),
                c.getDescription(),
                c.getCoverImageUrl(),
                c.getDifficulty(),
                c.getDurationHours(),
                c.getStatus(),
                products);
    }

    // ---------- Products ----------

    @Transactional(readOnly = true)
    public List<AdminProductResponse> listProducts(Long courseId) {
        List<CourseProduct> products = courseId != null
                ? courseProductRepository.findAllByCourseIdOrderByIdAsc(courseId)
                : courseProductRepository.findAll(org.springframework.data.domain.Sort.by("id").ascending());
        return products.stream().map(this::toProductResponse).toList();
    }

    @Transactional(readOnly = true)
    public AdminProductResponse getProduct(long id) {
        CourseProduct p = courseProductRepository.findById(id).orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
        return toProductResponse(p);
    }

    @Transactional
    public AdminProductResponse createProduct(AdminProductRequest req) {
        Course course = courseRepository.findById(req.courseId()).orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
        String currency = req.currency() != null && !req.currency().isBlank() ? req.currency().trim().toUpperCase() : DEFAULT_CURRENCY;
        CourseProduct p = CourseProduct.builder()
                .course(course)
                .title(req.title().trim())
                .description(req.description())
                .priceMinor(req.priceMinor())
                .currency(currency)
                .requiresLiveCohort(req.requiresLiveCohort())
                .status(req.status().trim().toUpperCase())
                .build();
        return toProductResponse(courseProductRepository.save(p));
    }

    @Transactional
    public AdminProductResponse updateProduct(long id, AdminProductReplaceRequest req) {
        CourseProduct p = courseProductRepository.findById(id).orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
        String currency = req.currency() != null && !req.currency().isBlank() ? req.currency().trim().toUpperCase() : DEFAULT_CURRENCY;
        p.setTitle(req.title().trim());
        p.setDescription(req.description());
        p.setPriceMinor(req.priceMinor());
        p.setCurrency(currency);
        p.setRequiresLiveCohort(req.requiresLiveCohort());
        p.setStatus(req.status().trim().toUpperCase());
        return toProductResponse(p);
    }

    @Transactional
    public void deleteProduct(long id) {
        if (enrollmentRepository.countByCourseProduct_Id(id) > 0) {
            throw new BusinessException(ErrorCode.RESOURCE_IN_USE);
        }
        List<Cohort> cohorts = cohortRepository.findAllByCourseProductIdOrderByStartsAtAsc(id);
        for (Cohort c : cohorts) {
            if (c.getSeatSold() > 0) {
                throw new BusinessException(ErrorCode.RESOURCE_IN_USE);
            }
        }
        cohortRepository.deleteAll(cohorts);
        courseProductRepository.deleteById(id);
    }

    private AdminProductResponse toProductResponse(CourseProduct p) {
        return new AdminProductResponse(
                p.getId(),
                p.getCourse().getId(),
                p.getCourse().getTitle(),
                p.getTitle(),
                p.getDescription(),
                p.getPriceMinor(),
                p.getCurrency(),
                p.isRequiresLiveCohort(),
                p.getStatus());
    }

    // ---------- Cohorts ----------

    @Transactional(readOnly = true)
    public List<AdminCohortResponse> listCohortsForProduct(long productId) {
        validateProduct(productId);
        return cohortRepository.findAllByCourseProductIdOrderByStartsAtAsc(productId).stream()
                .map(this::toCohortResponse)
                .toList();
    }

    @Transactional
    public AdminCohortResponse createCohort(AdminCohortRequest req) {
        CourseProduct product = courseProductRepository.findById(req.courseProductId())
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
        if (req.seatTotal() < 0) {
            throw new BusinessException(ErrorCode.VALIDATION_ERROR);
        }
        Cohort c = Cohort.builder()
                .courseProduct(product)
                .name(req.name().trim())
                .startsAt(req.startsAt())
                .endsAt(req.endsAt())
                .seatTotal(req.seatTotal())
                .seatSold(0)
                .build();
        return toCohortResponse(cohortRepository.save(c));
    }

    @Transactional
    public AdminCohortResponse updateCohort(long id, AdminCohortReplaceRequest req) {
        Cohort c = cohortRepository.findById(id).orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
        if (req.seatTotal() < c.getSeatSold()) {
            throw new BusinessException(ErrorCode.VALIDATION_ERROR);
        }
        c.setName(req.name().trim());
        c.setStartsAt(req.startsAt());
        c.setEndsAt(req.endsAt());
        c.setSeatTotal(req.seatTotal());
        return toCohortResponse(c);
    }

    @Transactional
    public void deleteCohort(long id) {
        Cohort c = cohortRepository.findById(id).orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
        if (c.getSeatSold() > 0) {
            throw new BusinessException(ErrorCode.RESOURCE_IN_USE);
        }
        cohortRepository.delete(c);
    }

    private void validateProduct(long productId) {
        courseProductRepository.findById(productId).orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
    }

    private AdminCohortResponse toCohortResponse(Cohort c) {
        return new AdminCohortResponse(
                c.getId(),
                c.getCourseProduct().getId(),
                c.getName(),
                c.getStartsAt(),
                c.getEndsAt(),
                c.getSeatTotal(),
                c.getSeatSold());
    }
}
