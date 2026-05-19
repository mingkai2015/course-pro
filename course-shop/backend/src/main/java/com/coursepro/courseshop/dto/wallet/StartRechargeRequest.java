package com.coursepro.courseshop.dto.wallet;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record StartRechargeRequest(@NotNull @Min(100) Long amountMinor) {
}
