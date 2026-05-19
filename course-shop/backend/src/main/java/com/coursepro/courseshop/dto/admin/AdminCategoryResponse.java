package com.coursepro.courseshop.dto.admin;

public record AdminCategoryResponse(
        long id,
        String name,
        String slug,
        Long parentId,
        int sortOrder
) {
}
