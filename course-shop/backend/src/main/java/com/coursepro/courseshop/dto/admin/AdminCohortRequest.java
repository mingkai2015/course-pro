package com.coursepro.courseshop.dto.admin;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;

public record AdminCohortRequest(
        @NotNull Long courseProductId,
        @NotBlank String name,
        LocalDate startsAt,
        LocalDate endsAt,
        int seatTotal
) {
}
