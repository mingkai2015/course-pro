package com.coursepro.courseshop.dto.admin;

import java.time.Instant;
import java.util.List;

public record AdminConversationDetailResponse(
        Long id,
        String sessionId,
        Instant createdAt,
        Instant lastActive,
        Integer messageCount,
        List<AdminMessageDto> messages
) {
}
