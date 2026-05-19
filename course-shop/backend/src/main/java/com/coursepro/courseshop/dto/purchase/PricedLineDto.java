package com.coursepro.courseshop.dto.purchase;

public record PricedLineDto(long productId, Long cohortId, int quantity, long unitPriceMinor, long lineTotalMinor) {
}
