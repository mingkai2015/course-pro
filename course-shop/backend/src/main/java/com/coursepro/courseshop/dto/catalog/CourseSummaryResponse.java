package com.coursepro.courseshop.dto.catalog;

public record CourseSummaryResponse(
        long id,
        String title,
        String subtitle,
        String difficulty,
        Integer durationHours,
        String categoryName,
        String majorSubject,
        String majorSubjectLabel
) {
}
