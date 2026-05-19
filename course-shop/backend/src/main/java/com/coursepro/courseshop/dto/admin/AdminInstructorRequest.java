package com.coursepro.courseshop.dto.admin;

import jakarta.validation.constraints.NotBlank;

public record AdminInstructorRequest(
        @NotBlank String name,
        String bio,
        String avatarUrl
) {
}
