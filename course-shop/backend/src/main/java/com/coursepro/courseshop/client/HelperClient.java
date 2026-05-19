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
 * <p>健壮性保证：
 * <ul>
 *   <li><b>@Retry</b>：瞬时网络抖动自动重试（最多 3 次，指数退避），
 *       由 Outbox 的 markFailure() 做更长周期的退避重试作为兜底</li>
 *   <li><b>@CircuitBreaker</b>：course-helper 持续不可用时快速熔断（50% 失败率），
 *       30s 后自动半开探测，保护 OutboxWorker 不被长时间阻塞</li>
 *   <li>异常向上抛出 —— 由 OutboxWorker 捕获并决定是否重新入队</li>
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
        factory.setConnectTimeout(3_000);   // 3s 连接超时
        factory.setReadTimeout(30_000);     // 30s 读取超时（indexAll 可能较慢）
        this.restClient = RestClient.builder()
                .baseUrl(helperProperties.getBaseUrl())
                .requestFactory(factory)
                .build();
    }

    /**
     * 触发单文件索引。
     * 失败时抛出异常，由 OutboxWorker 捕获并记录重试。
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
     * 触发全量重建索引。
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
     * 删除文档对应的所有向量。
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
