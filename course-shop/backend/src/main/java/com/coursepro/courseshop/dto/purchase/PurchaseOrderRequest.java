package com.coursepro.courseshop.dto.purchase;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

import java.util.List;
import java.util.UUID;

public record PurchaseOrderRequest(
        @NotNull UUID requestId,
        @Valid List<OrderLineRequest> lines
) {
}
