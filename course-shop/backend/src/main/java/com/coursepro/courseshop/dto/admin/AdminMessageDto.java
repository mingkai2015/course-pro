package com.coursepro.courseshop.dto.admin;

import java.time.Instant;

public record AdminMessageDto(
        Long id,
        String role,
        String content,
        Instant createdAt
) {
}
