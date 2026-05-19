package com.coursepro.courseshop.service;

import com.coursepro.courseshop.dto.me.EnrollmentListResponse;
import com.coursepro.courseshop.dto.me.EnrollmentResponse;
import com.coursepro.courseshop.entity.Cohort;
import com.coursepro.courseshop.entity.Enrollment;
import com.coursepro.courseshop.repository.EnrollmentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class MeEnrollmentService {

    private final EnrollmentRepository enrollmentRepository;

    @Transactional(readOnly = true)
    public EnrollmentListResponse list(long userId) {
        var items = enrollmentRepository.findAllForUserWithDetails(userId).stream()
                .map(this::toResponse)
                .toList();
        return new EnrollmentListResponse(items);
    }

    private EnrollmentResponse toResponse(Enrollment e) {
        Cohort cohort = e.getCohort();
        int total = cohort != null ? cohort.getTotalLessons() : 0;
        int attended = e.getAttendedLessons();
        int remaining = Math.max(0, total - attended);

        String courseTitle = (e.getCourseProduct().getCourse() != null)
                ? e.getCourseProduct().getCourse().getTitle()
                : e.getCourseProduct().getTitle();

        return new EnrollmentResponse(
                e.getId(),
                e.getCourseProduct().getId(),
                e.getCourseProduct().getTitle(),
                courseTitle,
                cohort != null ? cohort.getId() : null,
                cohort != null ? cohort.getName() : null,
                cohort != null && cohort.getStartsAt() != null ? cohort.getStartsAt().toString() : null,
                cohort != null && cohort.getEndsAt() != null ? cohort.getEndsAt().toString() : null,
                total,
                attended,
                remaining,
                e.getStatus().name(),
                e.getCreatedAt().toString()
        );
    }
}
