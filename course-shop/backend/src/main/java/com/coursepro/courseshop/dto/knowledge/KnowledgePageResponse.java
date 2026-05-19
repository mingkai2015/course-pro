package com.coursepro.courseshop.dto.knowledge;

public record KnowledgePageResponse(
    long id,
    String slug,
    String title,
    String content,
    String visibility,
    int contentVersion,
    String publishedAt,
    String contentModule
) {}
