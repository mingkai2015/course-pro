package com.coursepro.courseshop.dto.admin;

import java.time.Instant;

public record AdminUserListItem(
        Long id,
        String email,
        String role,
        Instant createdAt,
        Long walletBalanceMinor
) {
}
