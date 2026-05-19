package com.coursepro.courseshop.dto.purchase;

import java.util.List;

public record PurchasePreviewResponse(String currency, long totalMinor, List<PricedLineDto> lines) {
}
