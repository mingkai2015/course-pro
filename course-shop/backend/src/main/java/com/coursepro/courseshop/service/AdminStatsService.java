package com.coursepro.courseshop.service;

import com.coursepro.courseshop.dto.admin.AdminStatsResponse;
import com.coursepro.courseshop.repository.UserRepository;
import com.coursepro.courseshop.repository.ai.AiChatMessageRepository;
import com.coursepro.courseshop.repository.ai.AiConversationRepository;
import com.coursepro.courseshop.repository.ai.AiDocumentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;

@Service
@RequiredArgsConstructor
public class AdminStatsService {

    private final AiConversationRepository aiConversationRepository;
    private final AiChatMessageRepository aiChatMessageRepository;
    private final AiDocumentRepository aiDocumentRepository;
    private final UserRepository userRepository;
    private final AdminOrderStatsHelper orderStatsHelper;

    @Transactional(readOnly = true)
    public AdminStatsResponse getStats() {
        Instant startOfDayInstant = Instant.now().truncatedTo(ChronoUnit.DAYS);
        OffsetDateTime startOfDayOdt = startOfDayInstant.atOffset(ZoneOffset.UTC);

        long totalConversations = aiConversationRepository.count();
        long todayConversations = aiConversationRepository.countSince(startOfDayInstant);
        long totalMessages = aiChatMessageRepository.count();
        long todayMessages = aiChatMessageRepository.countSince(startOfDayOdt);
        long totalDocuments = aiDocumentRepository.count();
        long indexedDocuments = aiDocumentRepository.countByStatus("indexed");
        long totalUsers = userRepository.count();
        long totalOrders = orderStatsHelper.countAll();
        long todayOrders = orderStatsHelper.countSince(startOfDayInstant);
        long todayGmvMinor = orderStatsHelper.sumTotalMinorSince(startOfDayInstant);

        return new AdminStatsResponse(
                totalConversations,
                todayConversations,
                totalMessages,
                todayMessages,
                totalDocuments,
                indexedDocuments,
                totalUsers,
                totalOrders,
                todayOrders,
                todayGmvMinor
        );
    }
}
