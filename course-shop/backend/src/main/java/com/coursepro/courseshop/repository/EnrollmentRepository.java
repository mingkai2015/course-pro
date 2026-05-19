package com.coursepro.courseshop.repository;

import com.coursepro.courseshop.entity.Enrollment;
import com.coursepro.courseshop.enums.EnrollmentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface EnrollmentRepository extends JpaRepository<Enrollment, Long> {

    long countByCourseProduct_Id(Long courseProductId);

    @Query("SELECT CASE WHEN COUNT(e) > 0 THEN true ELSE false END FROM Enrollment e WHERE e.user.id = :userId AND e.courseProduct.id = :productId AND e.cohort IS NULL AND e.status = :status")
    boolean existsRecordedActive(@Param("userId") long userId, @Param("productId") long productId, @Param("status") EnrollmentStatus status);

    @Query("SELECT CASE WHEN COUNT(e) > 0 THEN true ELSE false END FROM Enrollment e WHERE e.user.id = :userId AND e.courseProduct.id = :productId AND e.cohort.id = :cohortId AND e.status = :status")
    boolean existsLiveActive(@Param("userId") long userId, @Param("productId") long productId, @Param("cohortId") long cohortId, @Param("status") EnrollmentStatus status);

    @Query("SELECT DISTINCT e FROM Enrollment e JOIN FETCH e.courseProduct p LEFT JOIN FETCH e.cohort c WHERE e.user.id = :userId ORDER BY e.createdAt DESC")
    List<Enrollment> findAllForUserWithDetails(@Param("userId") long userId);

    @Query("SELECT e FROM Enrollment e JOIN FETCH e.courseProduct p LEFT JOIN FETCH e.cohort WHERE e.user.id = :userId ORDER BY e.createdAt DESC")
    List<Enrollment> findAllByUserIdOrderByCreatedAtDesc(@Param("userId") long userId);

    /** Instructor: all enrollments for a cohort (roster). */
    @Query("""
        SELECT e FROM Enrollment e
        JOIN FETCH e.user u
        JOIN FETCH e.cohort c
        WHERE c.id = :cohortId
          AND e.status = 'ACTIVE'
        ORDER BY u.email
        """)
    List<Enrollment> findActiveByCohortId(@Param("cohortId") long cohortId);
}