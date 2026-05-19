package com.coursepro.courseshop.service;

import com.coursepro.courseshop.dto.instructor.*;
import com.coursepro.courseshop.entity.*;
import com.coursepro.courseshop.enums.AttendanceStatus;
import com.coursepro.courseshop.enums.LeaveRequestStatus;
import com.coursepro.courseshop.exception.BusinessException;
import com.coursepro.courseshop.enums.ErrorCode;
import com.coursepro.courseshop.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class InstructorPortalService {

    private final LessonRepository lessonRepository;
    private final LessonAttendanceRepository attendanceRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final LeaveRequestRepository leaveRequestRepository;
    private final UserRepository userRepository;

    // ─── Today's lessons ─────────────────────────────────────────────────────

    public List<InstructorLessonDto> getTodayLessons(long instructorUserId) {
        return lessonRepository
                .findTodayLessonsByInstructorUserId(instructorUserId, LocalDate.now())
                .stream()
                .map(l -> toInstructorLessonDto(l, countEnrollments(l.getCohort().getId())))
                .toList();
    }

    // ─── Roster (all students in cohort + optional lesson attendance) ────────

    public List<RosterStudentDto> getRoster(long cohortId, Long lessonId) {
        List<Enrollment> enrollments = enrollmentRepository.findActiveByCohortId(cohortId);

        // When lessonId is set, map attendance rows by enrollment
        Map<Long, LessonAttendance> attendanceMap = lessonId == null
                ? Map.of()
                : attendanceRepository.findByLessonIdWithEnrollment(lessonId)
                        .stream()
                        .collect(Collectors.toMap(a -> a.getEnrollment().getId(), a -> a));

        return enrollments.stream().map(e -> {
            LessonAttendance att = attendanceMap.get(e.getId());
            return new RosterStudentDto(
                    e.getId(),
                    e.getUser().getId(),
                    e.getUser().getEmail(),
                    att != null ? att.getStatus().name() : null,
                    att != null ? att.getNote() : null,
                    e.getCohort() != null ? e.getCohort().getTotalLessons() : 0,
                    e.getAttendedLessons()
            );
        }).toList();
    }

    // ─── Attendance (mark attendance for a student in a lesson) ──────────────

    @Transactional
    public void markAttendance(long lessonId, long markerUserId, MarkAttendanceRequest req) {
        Lesson lesson = lessonRepository.findById(lessonId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "Lesson not found"));

        Enrollment enrollment = enrollmentRepository.findById(req.enrollmentId())
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "Enrollment not found"));

        User marker = userRepository.findById(markerUserId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "User not found"));

        AttendanceStatus status = AttendanceStatus.valueOf(req.status());

        LessonAttendance attendance = attendanceRepository
                .findByLessonIdAndEnrollmentId(lessonId, req.enrollmentId())
                .orElseGet(() -> LessonAttendance.builder()
                        .lesson(lesson)
                        .enrollment(enrollment)
                        .build());

        AttendanceStatus prevStatus = attendance.getId() != null ? attendance.getStatus() : null;
        attendance.setStatus(status);
        attendance.setNote(req.note());
        attendance.setMarkedBy(marker);
        attendance.setMarkedAt(Instant.now());
        attendanceRepository.save(attendance);

        // Keep enrollment.attended_lessons in sync
        updateAttendedCount(enrollment, prevStatus, status);
    }

    /** Batch attendance (submit the whole class at once). */
    @Transactional
    public void markAttendanceBatch(long lessonId, long markerUserId, List<MarkAttendanceRequest> reqs) {
        for (MarkAttendanceRequest req : reqs) {
            markAttendance(lessonId, markerUserId, req);
        }
    }

    // ─── Leave approvals ─────────────────────────────────────────────────────

    public List<InstructorLeaveDto> getLeaves(long instructorUserId, String statusFilter) {
        if (statusFilter != null && !statusFilter.isBlank()) {
            LeaveRequestStatus status = LeaveRequestStatus.valueOf(statusFilter.toUpperCase());
            return leaveRequestRepository
                    .findByInstructorUserIdAndStatus(instructorUserId, status)
                    .stream().map(this::toInstructorLeaveDto).toList();
        }
        return leaveRequestRepository
                .findAllByInstructorUserId(instructorUserId)
                .stream().map(this::toInstructorLeaveDto).toList();
    }

    @Transactional
    public void reviewLeave(long leaveId, long reviewerUserId, ReviewLeaveRequest req) {
        LeaveRequest leave = leaveRequestRepository.findById(leaveId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "Leave request not found"));

        if (leave.getStatus() != LeaveRequestStatus.PENDING) {
            throw new BusinessException(ErrorCode.VALIDATION_ERROR, "This request has already been reviewed");
        }

        User reviewer = userRepository.findById(reviewerUserId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "User not found"));

        LeaveRequestStatus newStatus = "APPROVED".equalsIgnoreCase(req.action())
                ? LeaveRequestStatus.APPROVED
                : LeaveRequestStatus.REJECTED;

        leave.setStatus(newStatus);
        leave.setAdminNote(req.note());
        leave.setReviewedBy(reviewer);
        leave.setReviewedAt(Instant.now());
        leave.setUpdatedAt(Instant.now());
        leaveRequestRepository.save(leave);
    }

    // ─── Private helpers ─────────────────────────────────────────────────────

    private int countEnrollments(long cohortId) {
        return enrollmentRepository.findActiveByCohortId(cohortId).size();
    }

    private void updateAttendedCount(Enrollment enrollment,
                                      AttendanceStatus prev,
                                      AttendanceStatus next) {
        boolean prevPresent = isPresent(prev);
        boolean nextPresent = isPresent(next);
        if (!prevPresent && nextPresent) {
            enrollment.setAttendedLessons(enrollment.getAttendedLessons() + 1);
            enrollmentRepository.save(enrollment);
        } else if (prevPresent && !nextPresent) {
            enrollment.setAttendedLessons(Math.max(0, enrollment.getAttendedLessons() - 1));
            enrollmentRepository.save(enrollment);
        }
    }

    private boolean isPresent(AttendanceStatus s) {
        return s == AttendanceStatus.PRESENT || s == AttendanceStatus.LATE;
    }

    private InstructorLessonDto toInstructorLessonDto(Lesson l, int enrollmentCount) {
        Cohort cohort = l.getCohort();
        String courseTitle = cohort.getCourseProduct().getCourse().getTitle();
        String campusName = cohort.getCampus() != null ? cohort.getCampus().getDisplayName() : null;
        return new InstructorLessonDto(
                l.getId(),
                cohort.getId(),
                cohort.getName(),
                courseTitle,
                l.getLessonNumber(),
                l.getScheduledDate(),
                l.getStartTime(),
                l.getEndTime(),
                l.getTopic(),
                l.getStatus().name(),
                enrollmentCount,
                campusName,
                cohort.getRoom()
        );
    }

    private InstructorLeaveDto toInstructorLeaveDto(LeaveRequest lr) {
        Cohort cohort = lr.getEnrollment().getCohort();
        String courseTitle = lr.getEnrollment().getCourseProduct().getCourse().getTitle();
        return new InstructorLeaveDto(
                lr.getId(),
                lr.getEnrollment().getId(),
                lr.getUser().getId(),
                lr.getUser().getEmail(),
                courseTitle,
                cohort != null ? cohort.getName() : null,
                lr.getLeaveDate(),
                lr.getReason(),
                lr.getStatus().name(),
                lr.getAdminNote(),
                lr.getCreatedAt().toString()
        );
    }
}
