package com.coursepro.courseshop.scheduler;

import com.coursepro.courseshop.client.HelperClient;
import com.coursepro.courseshop.entity.OutboxEvent;
import com.coursepro.courseshop.repository.OutboxEventRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Map;

/**
 * Outbox transactional operations in a dedicated bean to avoid Spring AOP self-invocation.
 *
 * <p>OutboxWorker ({@code @Scheduled}) invokes methods on this class directly,
 * so each call goes through the Spring proxy and {@code @Transactional} works.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class OutboxEventProcessor {

    private final OutboxEventRepository outboxEventRepository;
    private final HelperClient helperClient;

    /**
     * Load a batch of pending events (SKIP LOCKED) in its own transaction.
     * Locks are released after commit; keep the fetch transaction short.
     */
    @Transactional
    public List<OutboxEvent> fetchBatch(int batchSize) {
        return outboxEventRepository.findPendingForProcessing(Instant.now(), batchSize);
    }

    /**
     * Process a single event in its own transaction: {@code markDone} on success,
     * {@code markFailure} (exponential backoff) on failure. Events are isolated.
     */
    @Transactional
    public void processSingle(OutboxEvent event) {
        // Reload to avoid using a detached entity across transactions
        OutboxEvent e = outboxEventRepository.findById(event.getId()).orElse(null);
        if (e == null || !"PENDING".equals(e.getStatus())) return;

        try {
            dispatch(e);
            e.markDone();
            log.info("OutboxWorker: event {} ({}) done", e.getId(), e.getEventType());
        } catch (Exception ex) {
            e.markFailure(ex.getMessage());
            if ("FAILED".equals(e.getStatus())) {
                log.error("OutboxWorker: event {} ({}) permanently failed after {} attempts: {}",
                        e.getId(), e.getEventType(), e.getAttempts(), ex.getMessage());
            } else {
                log.warn("OutboxWorker: event {} ({}) attempt {} failed, next retry at {}: {}",
                        e.getId(), e.getEventType(), e.getAttempts(), e.getNextRetry(), ex.getMessage());
            }
        }
        outboxEventRepository.save(e);
    }

    private void dispatch(OutboxEvent event) {
        Map<String, Object> payload = event.getPayload();
        switch (event.getEventType()) {
            case "DOCUMENT_INDEX" -> {
                String filename = (String) payload.get("filename");
                Long docId = toLong(payload.get("docId"));
                helperClient.indexFile(filename, docId);
            }
            case "DOCUMENT_INDEX_ALL" -> {
                boolean reset = Boolean.TRUE.equals(payload.get("reset"));
                helperClient.indexAll(reset);
            }
            case "VECTOR_DELETE" -> {
                Long docId = toLong(payload.get("docId"));
                helperClient.deleteVectors(docId);
            }
            default -> log.warn("OutboxWorker: unknown event type '{}', skipping", event.getEventType());
        }
    }

    private static Long toLong(Object val) {
        if (val instanceof Number n) return n.longValue();
        if (val instanceof String s) return Long.parseLong(s);
        throw new IllegalArgumentException("Cannot convert to Long: " + val);
    }
}
