package com.coursepro.courseshop.dto.admin;

import java.util.List;

public record AdminCourseDetailResponse(
        long id,
        Long categoryId,
        String categoryName,
        String majorSubject,
        String majorSubjectLabel,
        Long instructorId,
        String instructorName,
        String title,
        String subtitle,
        String description,
        String coverImageUrl,
        String difficulty,
        Integer durationHours,
        String status,
        List<AdminProductResponse> products
) {
}
