package com.coursepro.courseshop.dto.admin;

import jakarta.validation.constraints.NotBlank;

import java.time.LocalDate;

public record AdminCohortReplaceRequest(
        @NotBlank String name,
        LocalDate startsAt,
        LocalDate endsAt,
        int seatTotal
) {
}
