package com.coursepro.courseshop.repository;

import com.coursepro.courseshop.entity.LeaveRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface LeaveRequestRepository extends JpaRepository<LeaveRequest, Long> {

    @Query("""
            SELECT lr FROM LeaveRequest lr
            JOIN FETCH lr.enrollment e
            JOIN FETCH e.courseProduct cp
            LEFT JOIN FETCH e.cohort c
            WHERE lr.user.id = :userId
            ORDER BY lr.createdAt DESC
            """)
    List<LeaveRequest> findAllByUserIdWithDetails(@Param("userId") long userId);

    @Query("""
            SELECT lr FROM LeaveRequest lr
            WHERE lr.enrollment.id = :enrollmentId AND lr.user.id = :userId
            ORDER BY lr.leaveDate DESC
            """)
    List<LeaveRequest> findByEnrollmentAndUser(
            @Param("enrollmentId") long enrollmentId,
            @Param("userId") long userId);

    /** Instructor: all leave requests in own cohorts (enrollment → cohort → product → course → instructor.user). */
    @Query("""
            SELECT lr FROM LeaveRequest lr
            JOIN FETCH lr.enrollment e
            JOIN FETCH e.user u
            JOIN FETCH e.cohort c
            JOIN FETCH c.courseProduct cp
            JOIN FETCH cp.course co
            WHERE co.instructor.user.id = :instructorUserId
            ORDER BY lr.createdAt DESC
            """)
    List<LeaveRequest> findAllByInstructorUserId(@Param("instructorUserId") long instructorUserId);

    /** Filter by status. */
    @Query("""
            SELECT lr FROM LeaveRequest lr
            JOIN FETCH lr.enrollment e
            JOIN FETCH e.user u
            JOIN FETCH e.cohort c
            JOIN FETCH c.courseProduct cp
            JOIN FETCH cp.course co
            WHERE co.instructor.user.id = :instructorUserId
              AND lr.status = :status
            ORDER BY lr.createdAt DESC
            """)
    List<LeaveRequest> findByInstructorUserIdAndStatus(
            @Param("instructorUserId") long instructorUserId,
            @Param("status") com.coursepro.courseshop.enums.LeaveRequestStatus status);
}
