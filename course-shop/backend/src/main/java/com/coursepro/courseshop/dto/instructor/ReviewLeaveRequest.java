package com.coursepro.courseshop.dto.instructor;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

/** Request body for leave approval. */
public record ReviewLeaveRequest(
        @NotNull String action,   // APPROVED | REJECTED
        String note
) {}
