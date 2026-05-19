package com.coursepro.courseshop.dto.assistant;

import java.util.List;

/**
 * PII-minimized wallet summary for AI assistant.
 * Excludes any user-identifiable information.
 */
public record AssistantWalletView(
    String currency,
    long balanceMinor,
    List<LedgerEntryView> recentLedger
) {
    public record LedgerEntryView(
        String entryType,
        long amountMinor,
        String createdAt
    ) {}
}
