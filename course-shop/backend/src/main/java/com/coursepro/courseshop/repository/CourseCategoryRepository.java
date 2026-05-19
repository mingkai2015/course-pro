package com.coursepro.courseshop.repository;

import com.coursepro.courseshop.entity.CourseCategory;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CourseCategoryRepository extends JpaRepository<CourseCategory, Long> {

    long countByParent_Id(Long parentId);
}
