package com.coursepro.courseshop.dto.admin;

import com.coursepro.courseshop.dto.wallet.WalletSummaryResponse;

import java.time.Instant;

public record AdminUserDetailResponse(
        Long id,
        String email,
        String role,
        Instant createdAt,
        WalletSummaryResponse walletSummary
) {
}
