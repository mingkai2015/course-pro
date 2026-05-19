package com.coursepro.courseshop.dto.assistant;

/**
 * 账户资料（供 AI 助手在已登录场景下回答「我的信息」类问题）。
 * 不含密码；Stripe 客户 ID 仅用于账务关联说明。
 */
public record AssistantUserProfileView(
        long id,
        String email,
        String role,
        String createdAt,
        String updatedAt,
        String stripeCustomerId
) {}
