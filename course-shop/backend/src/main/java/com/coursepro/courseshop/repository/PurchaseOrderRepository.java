package com.coursepro.courseshop.repository;

import com.coursepro.courseshop.entity.PurchaseOrder;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface PurchaseOrderRepository extends JpaRepository<PurchaseOrder, Long> {

    @EntityGraph(attributePaths = {"lines", "lines.courseProduct", "lines.cohort"})
    Optional<PurchaseOrder> findByRequestId(UUID requestId);

    @EntityGraph(attributePaths = {"lines", "lines.courseProduct", "lines.cohort"})
    List<PurchaseOrder> findAllByUserIdOrderByCreatedAtDesc(long userId);

    @EntityGraph(attributePaths = {"lines", "lines.courseProduct", "lines.cohort", "user"})
    Optional<PurchaseOrder> findByIdAndUserId(long id, long userId);
}
