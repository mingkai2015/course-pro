package com.coursepro.courseshop.dto.purchase;

public record OrderLineResponse(long id, long productId, Long cohortId, int quantity, long unitPriceMinor, long lineTotalMinor) {
}
