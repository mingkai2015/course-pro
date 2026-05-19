package com.coursepro.courseshop.dto.me;

public record EnrollmentResponse(
        long id,
        long productId,
        String productTitle,
        String courseTitle,
        Long cohortId,
        String cohortName,
        String cohortStartsAt,
        String cohortEndsAt,
        int totalLessons,
        int attendedLessons,
        int remainingLessons,
        String status,
        String createdAt
) {}
