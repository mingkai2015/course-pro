package com.coursepro.courseshop.dto.admin;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record AdminProductRequest(
        @NotNull Long courseId,
        @NotBlank String title,
        String description,
        @NotNull @Min(0) Long priceMinor,
        String currency,
        boolean requiresLiveCohort,
        @NotBlank String status
) {
}
