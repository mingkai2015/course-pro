package com.coursepro.courseshop.dto.admin;

import java.time.Instant;

public record AdminDocumentListItem(
        Long id,
        String filename,
        String originalName,
        String category,
        Integer fileSize,
        String status,
        Instant uploadedAt
) {
}
