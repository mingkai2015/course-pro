package com.coursepro.courseshop.dto.catalog;

import java.util.List;

public record CourseDetailResponse(
        long id,
        String title,
        String subtitle,
        String description,
        String difficulty,
        Integer durationHours,
        String categoryName,
        String majorSubject,
        String majorSubjectLabel,
        String instructorName,
        List<ProductResponse> products
) {
}
