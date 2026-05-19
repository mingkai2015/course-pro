package com.coursepro.courseshop.entity.ai;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(schema = "ai", name = "trace_step")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AiTraceStep {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "trace_id", nullable = false)
    private Long traceId;

    @Column(name = "step_order")
    private Integer stepOrder;

    @Column(name = "node_type", length = 100)
    private String nodeType;

    @Column(name = "node_name", length = 255)
    private String nodeName;

    @Column(length = 50)
    private String status;

    @Column(name = "input_text", columnDefinition = "text")
    private String inputText;

    @Column(name = "output_text", columnDefinition = "text")
    private String outputText;

    @Column(name = "duration_ms")
    private Integer durationMs;
}
