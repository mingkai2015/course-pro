package com.coursepro.courseshop.service;

import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.sql.Timestamp;
import java.time.Instant;

/**
 * Helper that executes aggregate stats queries against the purchase_order table.
 * Uses JdbcTemplate to avoid N+1 issues and keep Stats queries simple.
 */
@Component
@RequiredArgsConstructor
public class AdminOrderStatsHelper {

    private final JdbcTemplate jdbcTemplate;

    public long countAll() {
        Long result = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM purchase_order WHERE status = 'PAID'",
                Long.class);
        return result != null ? result : 0L;
    }

    public long countSince(Instant since) {
        Long result = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM purchase_order WHERE status = 'PAID' AND created_at >= ?",
                Long.class, Timestamp.from(since));
        return result != null ? result : 0L;
    }

    public long sumTotalMinorSince(Instant since) {
        Long result = jdbcTemplate.queryForObject(
                "SELECT COALESCE(SUM(total_minor), 0) FROM purchase_order WHERE status = 'PAID' AND created_at >= ?",
                Long.class, Timestamp.from(since));
        return result != null ? result : 0L;
    }
}
