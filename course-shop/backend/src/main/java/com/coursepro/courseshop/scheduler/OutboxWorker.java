package com.coursepro.courseshop.scheduler;

import com.coursepro.courseshop.entity.OutboxEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Outbox event dispatcher.
 *
 * <p>Polls every 5 seconds and processes up to 20 events per batch.
 * Transactional work is delegated to {@link OutboxEventProcessor} (separate bean) to avoid Spring AOP self-invocation
 * so {@code @Transactional} applies correctly on {@code fetchBatch} / {@code processSingle}.
 *
 * <p>{@code FOR UPDATE SKIP LOCKED} ensures the same event is not processed twice across multiple instances.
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
