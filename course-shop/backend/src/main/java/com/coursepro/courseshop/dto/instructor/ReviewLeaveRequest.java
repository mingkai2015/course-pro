package com.coursepro.courseshop.dto.instructor;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

/** 请假审批请求体 */
public record ReviewLeaveRequest(
        @NotNull String action,   // APPROVED | REJECTED
        String note
) {}
