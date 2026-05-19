package com.coursepro.courseshop.repository.ai;

import com.coursepro.courseshop.entity.ai.AiConversation;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;

public interface AiConversationRepository extends JpaRepository<AiConversation, Long> {

    Page<AiConversation> findAllByOrderByLastActiveDesc(Pageable pageable);

    @Query("SELECT COUNT(c) FROM AiConversation c WHERE c.createdAt >= :since")
    long countSince(@Param("since") Instant since);
}
