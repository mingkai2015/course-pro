package com.coursepro.courseshop.dto.admin;

public record AdminTraceStepDto(
        Integer stepOrder,
        String nodeType,
        String nodeName,
        String status,
        String inputText,
        String outputText,
        Integer durationMs
) {
}
