package com.coursepro.courseshop.dto.admin;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record AdminWalletAdjustRequest(
        @NotNull
        Long amountMinor,
        @NotBlank
        String note
) {
}
