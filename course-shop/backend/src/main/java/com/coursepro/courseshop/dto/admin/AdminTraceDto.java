package com.coursepro.courseshop.dto.admin;

import java.util.List;

public record AdminTraceDto(
        Long id,
        String runId,
        String agent,
        Integer totalDurationMs,
        List<AdminTraceStepDto> steps
) {
}
