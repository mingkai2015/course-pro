package com.coursepro.courseshop.repository;

import com.coursepro.courseshop.entity.Lesson;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;

public interface LessonRepository extends JpaRepository<Lesson, Long> {

    List<Lesson> findByCohortIdOrderByLessonNumber(Long cohortId);

    /** All lessons today for an instructor (cohort → course_product → course → instructor). */
    @Query("""
        SELECT l FROM Lesson l
        JOIN FETCH l.cohort c
        LEFT JOIN FETCH c.campus cam
        JOIN FETCH c.courseProduct cp
        JOIN FETCH cp.course co
        WHERE co.instructor.user.id = :userId
          AND l.scheduledDate = :date
        ORDER BY l.startTime
        """)
    List<Lesson> findTodayLessonsByInstructorUserId(
            @Param("userId") Long userId,
            @Param("date") LocalDate date);

    /** All cohort IDs that have lessons for this instructor (roster entry points). */
    @Query("""
        SELECT DISTINCT l.cohort.id FROM Lesson l
        JOIN l.cohort c
        JOIN c.courseProduct cp
        JOIN cp.course co
        WHERE co.instructor.user.id = :userId
        """)
    List<Long> findCohortIdsByInstructorUserId(@Param("userId") Long userId);
}
