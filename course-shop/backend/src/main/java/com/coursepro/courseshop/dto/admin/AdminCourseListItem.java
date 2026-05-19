package com.coursepro.courseshop.dto.admin;

public record AdminCourseListItem(
        long id,
        String title,
        String status,
        Long categoryId,
        String categoryName,
        String majorSubject,
        String majorSubjectLabel,
        Long instructorId,
        String instructorName
) {
}
