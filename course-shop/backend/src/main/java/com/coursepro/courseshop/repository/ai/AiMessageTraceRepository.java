package com.coursepro.courseshop.repository.ai;

import com.coursepro.courseshop.entity.ai.AiMessageTrace;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AiMessageTraceRepository extends JpaRepository<AiMessageTrace, Long> {

    List<AiMessageTrace> findAllBySessionIdOrderByCreatedAt(String sessionId);
}
