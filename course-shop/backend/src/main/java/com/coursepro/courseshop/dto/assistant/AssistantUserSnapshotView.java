package com.coursepro.courseshop.dto.assistant;

import java.util.List;

/**
 * 当前用户在商城侧的可公开给助手的一份聚合视图（单次请求拉齐，便于模型作答）。
 */
public record AssistantUserSnapshotView(
        AssistantUserProfileView profile,
        AssistantWalletView wallet,
        List<AssistantOrderView> orders,
        List<AssistantEnrollmentView> enrollments
) {}
