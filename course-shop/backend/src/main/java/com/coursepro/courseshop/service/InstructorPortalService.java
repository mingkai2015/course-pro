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

    // ─── 今日课节 ──────────────────────────────────────────────────────────

    public List<InstructorLessonDto> getTodayLessons(long instructorUserId) {
        return lessonRepository
                .findTodayLessonsByInstructorUserId(instructorUserId, LocalDate.now())
                .stream()
                .map(l -> toInstructorLessonDto(l, countEnrollments(l.getCohort().getId())))
                .toList();
    }

    // ─── 花名册（某班期所有学员 + 某课节出勤状态） ─────────────────────────

    public List<RosterStudentDto> getRoster(long cohortId, Long lessonId) {
        List<Enrollment> enrollments = enrollmentRepository.findActiveByCohortId(cohortId);

        // 如果指定了课节，拿出勤记录做 map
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

    // ─── 打卡（标记某课节某学员的出勤） ────────────────────────────────────

    @Transactional
    public void markAttendance(long lessonId, long markerUserId, MarkAttendanceRequest req) {
        Lesson lesson = lessonRepository.findById(lessonId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "课节不存在"));

        Enrollment enrollment = enrollmentRepository.findById(req.enrollmentId())
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "报名记录不存在"));

        User marker = userRepository.findById(markerUserId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "用户不存在"));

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

        // 同步更新 enrollment.attended_lessons
        updateAttendedCount(enrollment, prevStatus, status);
    }

    /** 批量打卡（一次提交整个班级） */
    @Transactional
    public void markAttendanceBatch(long lessonId, long markerUserId, List<MarkAttendanceRequest> reqs) {
        for (MarkAttendanceRequest req : reqs) {
            markAttendance(lessonId, markerUserId, req);
        }
    }

    // ─── 请假审批 ──────────────────────────────────────────────────────────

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
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "请假申请不存在"));

        if (leave.getStatus() != LeaveRequestStatus.PENDING) {
            throw new BusinessException(ErrorCode.VALIDATION_ERROR, "该申请已审批，无法重复操作");
        }

        User reviewer = userRepository.findById(reviewerUserId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "用户不存在"));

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

    // ─── 私有辅助 ──────────────────────────────────────────────────────────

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
