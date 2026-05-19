package com.coursepro.courseshop.dto.knowledge;

public record KnowledgePageSummary(
    long id,
    String slug,
    String title,
    String visibility,
    int contentVersion,
    String publishedAt,
    String contentModule
) {}
