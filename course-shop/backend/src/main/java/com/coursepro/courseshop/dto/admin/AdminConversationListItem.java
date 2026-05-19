package com.coursepro.courseshop.dto.admin;

import java.time.Instant;

public record AdminConversationListItem(
        Long id,
        String sessionId,
        Instant createdAt,
        Instant lastActive,
        Integer messageCount,
        String preview
) {
}
