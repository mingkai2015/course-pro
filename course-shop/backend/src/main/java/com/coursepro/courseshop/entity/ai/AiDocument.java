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

import java.time.OffsetDateTime;

@Entity
@Table(schema = "ai", name = "document")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AiDocument {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 500)
    private String filename;

    @Column(name = "original_name", length = 500)
    private String originalName;

    @Column(length = 100)
    private String category;

    @Column(name = "file_size")
    private Integer fileSize;

    @Column(length = 50)
    private String status;

    @Column(name = "uploaded_at", columnDefinition = "TIMESTAMPTZ DEFAULT NOW()")
    private OffsetDateTime uploadedAt;
}
