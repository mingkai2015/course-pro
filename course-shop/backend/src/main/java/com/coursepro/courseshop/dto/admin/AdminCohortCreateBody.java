package com.coursepro.courseshop.dto.admin;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

import java.time.LocalDate;

public record AdminCohortCreateBody(
        @NotBlank String name,
        LocalDate startsAt,
        LocalDate endsAt,
        @Min(0) int seatTotal
) {
}
