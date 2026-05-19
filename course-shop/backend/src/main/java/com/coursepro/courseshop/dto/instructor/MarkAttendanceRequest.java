package com.coursepro.courseshop.dto.instructor;

import jakarta.validation.constraints.NotNull;

/** 批量打卡请求体 */
public record MarkAttendanceRequest(
        @NotNull long enrollmentId,
        @NotNull String status,    // PRESENT | ABSENT | LATE | LEAVE_APPROVED
        String note
) {}
