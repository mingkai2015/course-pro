package com.coursepro.courseshop.dto.purchase;

import java.util.List;

public record PurchaseOrderResponse(long id, String requestId, String status, String currency, long totalMinor, String createdAt, List<OrderLineResponse> lines) {
}
