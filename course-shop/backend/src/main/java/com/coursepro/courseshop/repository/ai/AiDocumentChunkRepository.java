package com.coursepro.courseshop.repository.ai;

import com.coursepro.courseshop.entity.ai.AiDocumentChunk;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AiDocumentChunkRepository extends JpaRepository<AiDocumentChunk, Long> {

    Page<AiDocumentChunk> findAllByDocumentIdOrderByChunkIndex(Long documentId, Pageable pageable);
}
