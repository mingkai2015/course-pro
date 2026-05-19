package com.coursepro.courseshop.dto.admin;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record AdminRoleUpdateRequest(
        @NotBlank
        @Pattern(regexp = "ADMIN|USER", message = "role must be ADMIN or USER")
        String role
) {
}
