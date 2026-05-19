package com.coursepro.courseshop.dto.instructor;

import java.time.LocalDate;

/** Leave request row for the instructor portal. */
public record InstructorLeaveDto(
        long id,
        long enrollmentId,
        long userId,
        String studentEmail,
        String courseTitle,
        String cohortName,
        LocalDate leaveDate,
        String reason,
        String status,
        String adminNote,
        String createdAt
) {}
