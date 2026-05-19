package com.coursepro.courseshop.repository;

import com.coursepro.courseshop.entity.Cohort;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CohortRepository extends JpaRepository<Cohort, Long> {

    List<Cohort> findAllByCourseProductIdOrderByStartsAtAsc(Long productId);

    @Modifying
    @Query(value = "UPDATE cohort SET seat_sold = seat_sold + :qty WHERE id = :id AND seat_sold + :qty <= seat_total", nativeQuery = true)
    int incrementSoldIfCapacity(@Param("id") long id, @Param("qty") int qty);

    @Query("SELECT c FROM Cohort c JOIN FETCH c.courseProduct p WHERE c.id = :id AND p.id = :productId")
    Optional<Cohort> findByIdAndProductId(@Param("id") Long id, @Param("productId") Long productId);
}
