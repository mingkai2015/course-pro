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
 * Outbox 事务操作提取到独立 Bean，避免 Spring AOP 自调用问题。
 *
 * <p>OutboxWorker（@Scheduled）直接调用本类的方法，
 * 每次调用都通过 Spring 代理，@Transactional 可正确生效。
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class OutboxEventProcessor {

    private final OutboxEventRepository outboxEventRepository;
    private final HelperClient helperClient;

    /**
     * 在独立事务内抓取一批待处理事件（SKIP LOCKED）。
     * 事务提交后锁释放，fetchBatch 的事务尽量短。
     */
    @Transactional
    public List<OutboxEvent> fetchBatch(int batchSize) {
        return outboxEventRepository.findPendingForProcessing(Instant.now(), batchSize);
    }

    /**
     * 在独立事务内处理单条事件，成功则 markDone，失败则 markFailure（指数退避）。
     * 各事件互不影响。
     */
    @Transactional
    public void processSingle(OutboxEvent event) {
        // 重新加载，避免跨事务使用游离对象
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
