package com.coursepro.courseshop.dto.admin;

public record AdminProductResponse(
        long id,
        long courseId,
        String courseTitle,
        String title,
        String description,
        long priceMinor,
        String currency,
        boolean requiresLiveCohort,
        String status
) {
}
