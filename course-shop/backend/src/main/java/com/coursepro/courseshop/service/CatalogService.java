package com.coursepro.courseshop.service;

import com.coursepro.courseshop.dto.catalog.CohortResponse;
import com.coursepro.courseshop.dto.catalog.CourseDetailResponse;
import com.coursepro.courseshop.dto.catalog.CourseSummaryResponse;
import com.coursepro.courseshop.dto.catalog.ProductResponse;
import com.coursepro.courseshop.entity.Course;
import com.coursepro.courseshop.enums.ErrorCode;
import com.coursepro.courseshop.enums.MajorSubject;
import com.coursepro.courseshop.exception.BusinessException;
import com.coursepro.courseshop.repository.CohortRepository;
import com.coursepro.courseshop.repository.CourseProductRepository;
import com.coursepro.courseshop.repository.CourseRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class CatalogService {

    private static final String PUBLISHED = "PUBLISHED";
    private static final String ACTIVE = "ACTIVE";

    private final CourseRepository courseRepository;
    private final CourseProductRepository courseProductRepository;
    private final CohortRepository cohortRepository;

    @Transactional(readOnly = true)
    public List<CourseSummaryResponse> listCourses() {
        return courseRepository.findAllPublished(PUBLISHED).stream().map(this::toSummary).toList();
    }

    @Transactional(readOnly = true)
    public CourseDetailResponse getCourse(Long id) {
        Course course = courseRepository.findPublishedById(id, PUBLISHED).orElseThrow(() -> new BusinessException(ErrorCode.COURSE_NOT_FOUND));
        var products = courseProductRepository.findAllByCourseIdAndStatus(id, ACTIVE).stream()
                .map(p -> new ProductResponse(
                        p.getId(),
                        p.getTitle(),
                        p.getDescription(),
                        p.getPriceMinor(),
                        p.getCurrency(),
                        p.isRequiresLiveCohort(),
                        cohortRepository.findAllByCourseProductIdOrderByStartsAtAsc(p.getId()).stream()
                                .map(c -> new CohortResponse(
                                        c.getId(),
                                        c.getName(),
                                        c.getStartsAt() != null ? c.getStartsAt().toString() : null,
                                        c.getEndsAt() != null ? c.getEndsAt().toString() : null,
                                        c.getSeatTotal(),
                                        c.getSeatSold()
                                ))
                                .toList()
                ))
                .toList();

        String categoryName = course.getCategory() != null ? course.getCategory().getName() : null;
        MajorSubject major = course.getMajorSubject();
        String majorCode = major != null ? major.name() : null;
        String majorLabel = major != null ? major.displayName() : null;
        String instructorName = course.getInstructor() != null ? course.getInstructor().getName() : null;
        return new CourseDetailResponse(
                course.getId(),
                course.getTitle(),
                course.getSubtitle(),
                course.getDescription(),
                course.getDifficulty(),
                course.getDurationHours(),
                categoryName,
                majorCode,
                majorLabel,
                instructorName,
                products
        );
    }

    private CourseSummaryResponse toSummary(Course c) {
        String categoryName = c.getCategory() != null ? c.getCategory().getName() : null;
        MajorSubject major = c.getMajorSubject();
        String majorCode = major != null ? major.name() : null;
        String majorLabel = major != null ? major.displayName() : null;
        return new CourseSummaryResponse(
                c.getId(), c.getTitle(), c.getSubtitle(), c.getDifficulty(), c.getDurationHours(), categoryName, majorCode, majorLabel);
    }
}
