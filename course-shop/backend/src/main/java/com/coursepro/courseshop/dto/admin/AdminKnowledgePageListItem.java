package com.coursepro.courseshop.dto.admin;

public record AdminKnowledgePageListItem(
        long id,
        String slug,
        String title,
        String visibility,
        String contentModule,
        int contentVersion,
        String updatedAt
) {
}
