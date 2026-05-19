package com.coursepro.courseshop.repository;

import com.coursepro.courseshop.entity.CourseProduct;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CourseProductRepository extends JpaRepository<CourseProduct, Long> {

    List<CourseProduct> findAllByCourseIdOrderByIdAsc(Long courseId);

    long countByCourse_Id(Long courseId);

    List<CourseProduct> findAllByCourseIdAndStatus(Long courseId, String status);

    @Query("SELECT p FROM CourseProduct p JOIN FETCH p.course c WHERE p.id IN :ids AND p.status = 'ACTIVE' AND c.status = 'PUBLISHED'")
    List<CourseProduct> findActiveByIdsFetch(@Param("ids") List<Long> ids);
}
