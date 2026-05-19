package com.coursepro.courseshop.dto.wallet;

import java.util.List;

public record WalletSummaryResponse(String currency, long balanceMinor, List<LedgerSummaryDto> recentLedger) {
}
