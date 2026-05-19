package com.coursepro.courseshop.repository;

import com.coursepro.courseshop.entity.Campus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CampusRepository extends JpaRepository<Campus, Long> {

    List<Campus> findAllByOrderBySortOrderAscIdAsc();

    Optional<Campus> findBySlug(String slug);
}
