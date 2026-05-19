package com.coursepro.courseshop.dto.instructor;

import jakarta.validation.constraints.NotNull;

/** Batch attendance request body. */
public record MarkAttendanceRequest(
        @NotNull long enrollmentId,
        @NotNull String status,    // PRESENT | ABSENT | LATE | LEAVE_APPROVED
        String note
) {}
