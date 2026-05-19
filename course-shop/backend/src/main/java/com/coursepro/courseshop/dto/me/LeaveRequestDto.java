package com.coursepro.courseshop.dto.me;

public record LeaveRequestDto(
        long id,
        long enrollmentId,
        String courseTitle,
        String cohortName,
        String leaveDate,
        String reason,
        String status,
        String adminNote,
        String createdAt
) {}
