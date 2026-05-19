package com.coursepro.courseshop.repository;

import com.coursepro.courseshop.entity.LessonAttendance;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface LessonAttendanceRepository extends JpaRepository<LessonAttendance, Long> {

    /** All attendance records for a lesson (with student info). */
    @Query("""
        SELECT a FROM LessonAttendance a
        JOIN FETCH a.enrollment e
        JOIN FETCH e.user u
        WHERE a.lesson.id = :lessonId
        ORDER BY u.email
        """)
    List<LessonAttendance> findByLessonIdWithEnrollment(@Param("lessonId") Long lessonId);

    Optional<LessonAttendance> findByLessonIdAndEnrollmentId(Long lessonId, Long enrollmentId);

    /** All attendance for a student in a cohort (My Courses on student side). */
    @Query("""
        SELECT a FROM LessonAttendance a
        JOIN FETCH a.lesson l
        WHERE l.cohort.id = :cohortId
          AND a.enrollment.id = :enrollmentId
        ORDER BY l.lessonNumber
        """)
    List<LessonAttendance> findByCohortAndEnrollment(
            @Param("cohortId") Long cohortId,
            @Param("enrollmentId") Long enrollmentId);
}
