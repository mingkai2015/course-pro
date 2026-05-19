package com.coursepro.courseshop.dto.admin;

import jakarta.validation.constraints.NotBlank;

public record AdminCategoryRequest(
        @NotBlank String name,
        String slug,
        Long parentId,
        int sortOrder
) {
}
