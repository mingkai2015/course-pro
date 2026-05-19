package com.coursepro.courseshop.dto.instructor;

/** One student on the cohort roster. */
public record RosterStudentDto(
        long enrollmentId,
        long userId,
        String email,
        String attendanceStatus,   // this lesson: PRESENT | ABSENT | LATE | LEAVE_APPROVED | null (unmarked)
        String attendanceNote,
        int totalLessons,
        int attendedLessons
) {}
