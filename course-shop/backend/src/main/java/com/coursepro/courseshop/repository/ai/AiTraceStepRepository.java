package com.coursepro.courseshop.repository.ai;

import com.coursepro.courseshop.entity.ai.AiTraceStep;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AiTraceStepRepository extends JpaRepository<AiTraceStep, Long> {

    List<AiTraceStep> findAllByTraceIdOrderByStepOrder(Long traceId);
}
