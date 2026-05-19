package com.coursepro.courseshop.dto.assistant;

import java.util.List;

/**
 * PII-minimized order view for AI assistant.
 * Excludes any user-identifiable information.
 */
public record AssistantOrderView(
    long id,
    String status,
    String currency,
    long totalMinor,
    String createdAt,
    List<OrderLineView> lines
) {
    public record OrderLineView(
        long productId,
        String productTitle,
        int quantity,
        long priceMinor
    ) {}
}
