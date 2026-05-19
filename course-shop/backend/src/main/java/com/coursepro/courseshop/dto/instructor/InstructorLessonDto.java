package com.coursepro.courseshop.dto.instructor;

import java.time.LocalDate;
import java.time.LocalTime;

/** Instructor-facing lesson view. */
public record InstructorLessonDto(
        long lessonId,
        long cohortId,
        String cohortName,
        String courseTitle,
        int lessonNumber,
        LocalDate scheduledDate,
        LocalTime startTime,
        LocalTime endTime,
        String topic,
        String status,          // SCHEDULED | COMPLETED | CANCELLED
        int enrollmentCount,
        String campusName,
        String room
) {}
