package com.coursepro.courseshop.client;

import com.coursepro.courseshop.config.HelperProperties;
import com.coursepro.courseshop.entity.User;
import com.coursepro.courseshop.enums.UserRole;
import com.coursepro.courseshop.security.JwtTokenProvider;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import io.github.resilience4j.retry.annotation.Retry;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestClient;

import java.time.Instant;
import java.util.Map;

/**
 * HTTP client for the course-helper AI service.
 *
 * <p>Resilience behavior:
 * <ul>
 *   <li><b>@Retry</b>: automatic retries on transient network errors (up to 3, exponential backoff);
 *       longer-interval backoff retries are handled by Outbox {@code markFailure()} as a safety net</li>
 *   <li><b>@CircuitBreaker</b>: opens quickly when course-helper is persistently unavailable (50% failure rate),
 *       half-opens after 30s to probe recovery, avoiding long blocking of OutboxWorker</li>
 *   <li>Exceptions propagate so OutboxWorker can catch them and decide whether to requeue</li>
 * </ul>
 */
@Slf4j
@Component
public class HelperClient {

    private static final String RESILIENCE_ID = "helperService";

    private final RestClient restClient;
    private final HelperProperties helperProperties;
    private final JwtTokenProvider jwtTokenProvider;

    public HelperClient(HelperProperties helperProperties, JwtTokenProvider jwtTokenProvider) {
        this.helperProperties = helperProperties;
        this.jwtTokenProvider = jwtTokenProvider;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(3_000);   // 3s connect timeout
        factory.setReadTimeout(30_000);     // 30s read timeout (indexAll can be slow)
        this.restClient = RestClient.builder()
                .baseUrl(helperProperties.getBaseUrl())
                .requestFactory(factory)
                .build();
    }

    /**
     * Trigger indexing for a single file.
     * On failure, throws so OutboxWorker can catch and schedule retries.
     */
    @Retry(name = RESILIENCE_ID)
    @CircuitBreaker(name = RESILIENCE_ID)
    public void indexFile(String filename, Long docId) {
        restClient.post()
                .uri("/api/admin/index/file")
                .header("Authorization", "Bearer " + resolveToken())
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("filename", filename, "doc_id", docId))
                .retrieve()
                .toBodilessEntity();
        log.info("HelperClient.indexFile: triggered for docId={} filename={}", docId, filename);
    }

    /**
     * Trigger a full index rebuild.
     */
    @Retry(name = RESILIENCE_ID)
    @CircuitBreaker(name = RESILIENCE_ID)
    public void indexAll(boolean reset) {
        restClient.post()
                .uri("/api/admin/index/all")
                .header("Authorization", "Bearer " + resolveToken())
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("reset", reset))
                .retrieve()
                .toBodilessEntity();
        log.info("HelperClient.indexAll: triggered with reset={}", reset);
    }

    /**
     * Delete all vectors associated with a document.
     */
    @Retry(name = RESILIENCE_ID)
    @CircuitBreaker(name = RESILIENCE_ID)
    public void deleteVectors(Long docId) {
        restClient.delete()
                .uri("/api/admin/vectors/{docId}", docId)
                .header("Authorization", "Bearer " + resolveToken())
                .retrieve()
                .toBodilessEntity();
        log.info("HelperClient.deleteVectors: triggered for docId={}", docId);
    }

    private String resolveToken() {
        if (StringUtils.hasText(helperProperties.getInternalToken())) {
            return helperProperties.getInternalToken();
        }
        User systemUser = User.builder()
                .id(-1L)
                .email("system@internal")
                .passwordHash("")
                .role(UserRole.ADMIN)
                .createdAt(Instant.now())
                .updatedAt(Instant.now())
                .build();
        return jwtTokenProvider.createToken(systemUser);
    }
}
