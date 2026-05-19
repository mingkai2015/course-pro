package com.coursepro.courseshop.dto.me;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;

public record CreateLeaveRequest(
        @NotNull long enrollmentId,
        @NotNull LocalDate leaveDate,
        @NotBlank String reason
) {}
