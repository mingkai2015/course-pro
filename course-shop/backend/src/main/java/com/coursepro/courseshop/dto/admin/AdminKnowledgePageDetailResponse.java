package com.coursepro.courseshop.dto.admin;

public record AdminKnowledgePageDetailResponse(
        long id,
        String slug,
        String title,
        String content,
        String visibility,
        String contentModule,
        int contentVersion,
        String publishedAt,
        String updatedAt
) {
}
