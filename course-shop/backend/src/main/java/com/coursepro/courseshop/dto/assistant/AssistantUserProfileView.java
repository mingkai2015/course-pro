package com.coursepro.courseshop.dto.assistant;

/**
 * Account profile for the AI assistant when the user is logged in (answers "my info" style questions).
 * No password; Stripe customer id is for billing linkage only.
 */
public record AssistantUserProfileView(
        long id,
        String email,
        String role,
        String createdAt,
        String updatedAt,
        String stripeCustomerId
) {}
