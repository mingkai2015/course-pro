package com.coursepro.courseshop.repository;

import com.coursepro.courseshop.entity.OutboxEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.List;

public interface OutboxEventRepository extends JpaRepository<OutboxEvent, Long> {

    /**
     * Fetch up to {@code batchSize} pending events; SKIP LOCKED is safe for multiple instances (different rows per worker).
     * {@code FOR UPDATE SKIP LOCKED} is embedded in SQL; no {@code @Lock} (not supported on native queries).
     * Must be called inside {@code @Transactional}.
     */
    @Query(value = """
            SELECT * FROM outbox_event
            WHERE status IN ('PENDING')
              AND next_retry <= :now
            ORDER BY created_at
            LIMIT :batchSize
            FOR UPDATE SKIP LOCKED
            """, nativeQuery = true)
    List<OutboxEvent> findPendingForProcessing(Instant now, int batchSize);
}
