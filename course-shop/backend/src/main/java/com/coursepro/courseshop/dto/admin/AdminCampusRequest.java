package com.coursepro.courseshop.dto.admin;

import jakarta.validation.constraints.NotBlank;

public record AdminCampusRequest(
        @NotBlank String slug,
        @NotBlank String displayName,
        @NotBlank String content,
        int sortOrder
) {
}
