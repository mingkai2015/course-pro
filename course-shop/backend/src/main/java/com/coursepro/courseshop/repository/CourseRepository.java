package com.coursepro.courseshop.repository;

import com.coursepro.courseshop.entity.Course;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CourseRepository extends JpaRepository<Course, Long> {

    @Query("SELECT DISTINCT c FROM Course c LEFT JOIN FETCH c.category LEFT JOIN FETCH c.instructor WHERE c.status = :status ORDER BY c.createdAt DESC")
    List<Course> findAllPublished(@Param("status") String status);

    @Query("SELECT DISTINCT c FROM Course c LEFT JOIN FETCH c.category LEFT JOIN FETCH c.instructor WHERE c.id = :id AND c.status = :status")
    Optional<Course> findPublishedById(@Param("id") Long id, @Param("status") String status);

    @Query("SELECT DISTINCT c FROM Course c LEFT JOIN FETCH c.category LEFT JOIN FETCH c.instructor ORDER BY c.id DESC")
    List<Course> findAllForAdmin();

    long countByInstructor_Id(Long instructorId);

    long countByCategory_Id(Long categoryId);
}
