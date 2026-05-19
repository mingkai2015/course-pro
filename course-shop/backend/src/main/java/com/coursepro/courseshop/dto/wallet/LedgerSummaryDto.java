package com.coursepro.courseshop.dto.wallet;

public record LedgerSummaryDto(String type, long amountMinor, String referenceType, Long referenceId, String createdAt) {
}
