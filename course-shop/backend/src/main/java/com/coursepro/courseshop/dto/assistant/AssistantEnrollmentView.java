package com.coursepro.courseshop.dto.assistant;

/**
 * PII-minimized enrollment view for AI assistant.
 * Excludes any user-identifiable information.
 */
public record AssistantEnrollmentView(
    long id,
    long productId,
    String productTitle,
    String courseTitle,
    Long cohortId,
    String cohortName,
    String status,
    String createdAt
) {}
