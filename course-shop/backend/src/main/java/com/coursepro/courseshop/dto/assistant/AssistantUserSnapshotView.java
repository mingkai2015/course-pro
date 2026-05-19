package com.coursepro.courseshop.dto.assistant;

import java.util.List;

/**
 * Single-shot aggregated view of the current shop user for the assistant (one round trip for the model).
 */
public record AssistantUserSnapshotView(
        AssistantUserProfileView profile,
        AssistantWalletView wallet,
        List<AssistantOrderView> orders,
        List<AssistantEnrollmentView> enrollments
) {}
