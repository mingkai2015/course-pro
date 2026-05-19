package com.coursepro.courseshop.dto.admin;

public record AdminCampusResponse(
        long id,
        String slug,
        String displayName,
        String content,
        int sortOrder
) {
}
