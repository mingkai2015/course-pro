package com.coursepro.courseshop.dto.admin;

public record AdminStatsResponse(
        long totalConversations,
        long todayConversations,
        long totalMessages,
        long todayMessages,
        long totalDocuments,
        long indexedDocuments,
        long totalUsers,
        long totalOrders,
        long todayOrders,
        long todayGmvMinor
) {
}
