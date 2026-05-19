package com.coursepro.courseshop.repository.ai;

import com.coursepro.courseshop.entity.ai.AiDocument;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AiDocumentRepository extends JpaRepository<AiDocument, Long> {

    Page<AiDocument> findAllByCategory(String category, Pageable pageable);

    @Query("SELECT COUNT(d) FROM AiDocument d WHERE d.status = :status")
    long countByStatus(@Param("status") String status);
}
