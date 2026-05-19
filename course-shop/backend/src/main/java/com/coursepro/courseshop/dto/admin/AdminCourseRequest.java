package com.coursepro.courseshop.dto.admin;

import jakarta.validation.constraints.NotBlank;

public record AdminCourseRequest(
        Long categoryId,
        Long instructorId,
        @NotBlank String title,
        String subtitle,
        String description,
        String coverImageUrl,
        String difficulty,
        Integer durationHours,
        String majorSubject,
        @NotBlank String status
) {
}
