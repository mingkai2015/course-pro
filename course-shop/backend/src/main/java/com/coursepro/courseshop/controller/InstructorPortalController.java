package com.coursepro.courseshop.controller;

import com.coursepro.courseshop.dto.instructor.*;
import com.coursepro.courseshop.security.SecurityUtils;
import com.coursepro.courseshop.service.InstructorPortalService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Instructor portal API — requires INSTRUCTOR or ADMIN (see SecurityConfig).
 */
@RestController
@RequestMapping("/api/instructor")
@RequiredArgsConstructor
public class InstructorPortalController {

    private final InstructorPortalService instructorPortalService;

    // ─── Today's lessons ─────────────────────────────────────────────────────

    /** GET /api/instructor/lessons/today */
    @GetMapping("/lessons/today")
    public ResponseEntity<List<InstructorLessonDto>> getTodayLessons(Authentication auth) {
        long userId = SecurityUtils.requireUserId(auth);
        return ResponseEntity.ok(instructorPortalService.getTodayLessons(userId));
    }

    // ─── Roster ──────────────────────────────────────────────────────────────

    /**
     * GET /api/instructor/cohorts/{cohortId}/roster
     * Optional ?lessonId= — if set, each student's attendance for that lesson is included.
     */
    @GetMapping("/cohorts/{cohortId}/roster")
    public ResponseEntity<List<RosterStudentDto>> getRoster(
            @PathVariable long cohortId,
            @RequestParam(required = false) Long lessonId) {

        return ResponseEntity.ok(instructorPortalService.getRoster(cohortId, lessonId));
    }

    // ─── Attendance ──────────────────────────────────────────────────────────

    /** POST /api/instructor/lessons/{lessonId}/attendance — single attendance update */
    @PostMapping("/lessons/{lessonId}/attendance")
    public ResponseEntity<Void> markAttendance(
            @PathVariable long lessonId,
            Authentication auth,
            @Valid @RequestBody MarkAttendanceRequest req) {

        long userId = SecurityUtils.requireUserId(auth);
        instructorPortalService.markAttendance(lessonId, userId, req);
        return ResponseEntity.ok().build();
    }

    /** POST /api/instructor/lessons/{lessonId}/attendance/batch — batch attendance */
    @PostMapping("/lessons/{lessonId}/attendance/batch")
    public ResponseEntity<Void> markAttendanceBatch(
            @PathVariable long lessonId,
            Authentication auth,
            @Valid @RequestBody List<MarkAttendanceRequest> reqs) {

        long userId = SecurityUtils.requireUserId(auth);
        instructorPortalService.markAttendanceBatch(lessonId, userId, reqs);
        return ResponseEntity.ok().build();
    }

    // ─── Leave approvals ─────────────────────────────────────────────────────

    /**
     * GET /api/instructor/leaves
     * Optional ?status=PENDING|APPROVED|REJECTED
     */
    @GetMapping("/leaves")
    public ResponseEntity<List<InstructorLeaveDto>> getLeaves(
            Authentication auth,
            @RequestParam(required = false) String status) {

        long userId = SecurityUtils.requireUserId(auth);
        return ResponseEntity.ok(instructorPortalService.getLeaves(userId, status));
    }

    /** POST /api/instructor/leaves/{leaveId}/review */
    @PostMapping("/leaves/{leaveId}/review")
    public ResponseEntity<Void> reviewLeave(
            @PathVariable long leaveId,
            Authentication auth,
            @Valid @RequestBody ReviewLeaveRequest req) {

        long userId = SecurityUtils.requireUserId(auth);
        instructorPortalService.reviewLeave(leaveId, userId, req);
        return ResponseEntity.ok().build();
    }
}
