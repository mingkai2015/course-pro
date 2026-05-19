package com.coursepro.courseshop.dto.purchase;

import jakarta.validation.Valid;

import java.util.List;

public record PurchasePreviewRequest(@Valid List<OrderLineRequest> lines) {
}
