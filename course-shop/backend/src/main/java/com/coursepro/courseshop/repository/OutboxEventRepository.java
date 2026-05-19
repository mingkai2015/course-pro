package com.coursepro.courseshop.repository;

import com.coursepro.courseshop.entity.OutboxEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.List;

public interface OutboxEventRepository extends JpaRepository<OutboxEvent, Long> {

    /**
     * 取出最多 {@code limit} 条待处理事件，SKIP LOCKED 保证多实例安全（各实例抢不同行）。
     * FOR UPDATE SKIP LOCKED 已内嵌于 SQL，无需 @Lock 注解（native query 不支持）。
     * 调用方必须在 @Transactional 内。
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
