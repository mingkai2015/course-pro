package com.coursepro.courseshop.repository.ai;

import com.coursepro.courseshop.entity.ai.AiChatMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.OffsetDateTime;
import java.util.List;

public interface AiChatMessageRepository extends JpaRepository<AiChatMessage, Long> {

    List<AiChatMessage> findAllByConversationIdOrderByCreatedAt(Long conversationId);

    @Query("SELECT COUNT(m) FROM AiChatMessage m WHERE m.createdAt >= :since")
    long countSince(@Param("since") OffsetDateTime since);

    /**
     * Returns the content of the first message in a conversation (used as preview).
     */
    @Query("SELECT m.content FROM AiChatMessage m WHERE m.conversationId = :conversationId ORDER BY m.createdAt ASC LIMIT 1")
    String findFirstContentByConversationId(@Param("conversationId") Long conversationId);
}
