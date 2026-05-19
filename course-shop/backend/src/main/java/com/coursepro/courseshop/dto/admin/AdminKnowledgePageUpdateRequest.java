package com.coursepro.courseshop.dto.admin;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record AdminKnowledgePageUpdateRequest(
        @NotBlank String title,
        @NotBlank String content,
        @NotNull String visibility,
        @NotNull String contentModule
) {
}
