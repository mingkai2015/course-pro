package com.coursepro.courseshop.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.Map;

/**
 * Transactional outbox event.
 *
 * <p>Writers insert this row in the same transaction as business data (atomic commit);
 * {@code OutboxWorker} polls and dispatches to the external service (course-helper).
 *
 * <p>State flow: PENDING → PROCESSING → DONE
 *                                    → FAILED (after max retries)
 */
@Entity
@Table(name = "outbox_event")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OutboxEvent {

    public static final int MAX_ATTEMPTS = 5;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "event_type", nullable = false, length = 50)
    private String eventType;   // DOCUMENT_INDEX | DOCUMENT_INDEX_ALL | VECTOR_DELETE

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "payload", nullable = false, columnDefinition = "jsonb")
    private Map<String, Object> payload;

    @Column(nullable = false, length = 20)
    @Builder.Default
    private String status = "PENDING";

    @Column(nullable = false)
    @Builder.Default
    private int attempts = 0;

    @Column(name = "next_retry", nullable = false)
    @Builder.Default
    private Instant nextRetry = Instant.now();

    @Column(name = "error_msg")
    private String errorMsg;

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    @Builder.Default
    private Instant updatedAt = Instant.now();

    // ── Factory methods ─────────────────────────────────────────────────────

    public static OutboxEvent documentIndex(String filename, Long docId) {
        return OutboxEvent.builder()
                .eventType("DOCUMENT_INDEX")
                .payload(Map.of("filename", filename, "docId", docId))
                .build();
    }

    public static OutboxEvent documentIndexAll(boolean reset) {
        return OutboxEvent.builder()
                .eventType("DOCUMENT_INDEX_ALL")
                .payload(Map.of("reset", reset))
                .build();
    }

    public static OutboxEvent vectorDelete(Long docId) {
        return OutboxEvent.builder()
                .eventType("VECTOR_DELETE")
                .payload(Map.of("docId", docId))
                .build();
    }

    // ── State transitions ─────────────────────────────────────────────────────

    public void markDone() {
        this.status = "DONE";
        this.updatedAt = Instant.now();
    }

    /** Record failure with exponential backoff: 1s, 2s, 4s, 8s, 16s; marks FAILED after {@link #MAX_ATTEMPTS}. */
    public void markFailure(String reason) {
        this.attempts++;
        this.errorMsg = reason;
        this.updatedAt = Instant.now();

        if (this.attempts >= MAX_ATTEMPTS) {
            this.status = "FAILED";
        } else {
            this.status = "PENDING";
            long backoffSeconds = (long) Math.pow(2, this.attempts);
            this.nextRetry = Instant.now().plusSeconds(backoffSeconds);
        }
    }
}
