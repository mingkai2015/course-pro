package com.coursepro.courseshop.dto.instructor;

/** 班级花名册中的一名学员 */
public record RosterStudentDto(
        long enrollmentId,
        long userId,
        String email,
        String attendanceStatus,   // 本课节: PRESENT | ABSENT | LATE | LEAVE_APPROVED | null(未标记)
        String attendanceNote,
        int totalLessons,
        int attendedLessons
) {}
