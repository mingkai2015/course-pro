package com.coursepro.courseshop.scheduler;

import com.coursepro.courseshop.entity.OutboxEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Outbox 事件调度器。
 *
 * <p>每 5 秒轮询一次，每批最多处理 20 条。
 * 事务操作委托给 {@link OutboxEventProcessor}（独立 Bean）以避免 Spring AOP 自调用问题，
 * 确保 @Transactional 在 fetchBatch / processSingle 上正确生效。
 *
 * <p>FOR UPDATE SKIP LOCKED 保证多实例部署时不重复处理同一条事件。
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class OutboxWorker {

    private static final int BATCH_SIZE = 20;

    private final OutboxEventProcessor processor;

    @Scheduled(fixedDelay = 5_000)
    public void processPendingEvents() {
        List<OutboxEvent> batch = processor.fetchBatch(BATCH_SIZE);
        if (batch.isEmpty()) return;

        log.info("OutboxWorker: processing {} event(s)", batch.size());
        for (OutboxEvent event : batch) {
            processor.processSingle(event);
        }
    }
}
