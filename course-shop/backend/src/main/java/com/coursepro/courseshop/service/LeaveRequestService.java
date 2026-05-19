package com.coursepro.courseshop.service;

import com.coursepro.courseshop.dto.me.CreateLeaveRequest;
import com.coursepro.courseshop.dto.me.LeaveRequestDto;
import com.coursepro.courseshop.entity.Enrollment;
import com.coursepro.courseshop.entity.LeaveRequest;
import com.coursepro.courseshop.entity.User;
import com.coursepro.courseshop.enums.ErrorCode;
import com.coursepro.courseshop.enums.LeaveRequestStatus;
import com.coursepro.courseshop.exception.BusinessException;
import com.coursepro.courseshop.repository.EnrollmentRepository;
import com.coursepro.courseshop.repository.LeaveRequestRepository;
import com.coursepro.courseshop.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
@RequiredArgsConstructor
public class LeaveRequestService {

    private final LeaveRequestRepository leaveRequestRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final UserRepository userRepository;

    @Transactional
    public LeaveRequestDto create(long userId, CreateLeaveRequest req) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.USER_NOT_FOUND));

        Enrollment enrollment = enrollmentRepository.findById(req.enrollmentId())
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));

        // Ensure the enrollment belongs to this user
        if (!enrollment.getUser().getId().equals(userId)) {
            throw new BusinessException(ErrorCode.FORBIDDEN);
        }

        Instant now = Instant.now();
        LeaveRequest lr = LeaveRequest.builder()
                .enrollment(enrollment)
                .user(user)
                .leaveDate(req.leaveDate())
                .reason(req.reason())
                .status(LeaveRequestStatus.PENDING)
                .createdAt(now)
                .updatedAt(now)
                .build();

        lr = leaveRequestRepository.save(lr);
        return toDto(lr);
    }

    @Transactional(readOnly = true)
    public List<LeaveRequestDto> listForUser(long userId) {
        return leaveRequestRepository.findAllByUserIdWithDetails(userId).stream()
                .map(this::toDto)
                .toList();
    }

    private LeaveRequestDto toDto(LeaveRequest lr) {
        Enrollment e = lr.getEnrollment();
        String courseTitle = (e.getCourseProduct().getCourse() != null)
                ? e.getCourseProduct().getCourse().getTitle()
                : e.getCourseProduct().getTitle();
        String cohortName = e.getCohort() != null ? e.getCohort().getName() : null;

        return new LeaveRequestDto(
                lr.getId(),
                e.getId(),
                courseTitle,
                cohortName,
                lr.getLeaveDate().toString(),
                lr.getReason(),
                lr.getStatus().name(),
                lr.getAdminNote(),
                lr.getCreatedAt().toString()
        );
    }
}
