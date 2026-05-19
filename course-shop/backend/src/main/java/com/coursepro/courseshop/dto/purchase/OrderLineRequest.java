package com.coursepro.courseshop.dto.purchase;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record OrderLineRequest(
        @NotNull Long productId,
        Long cohortId,
        @NotNull @Min(1) Integer quantity
) {
}
