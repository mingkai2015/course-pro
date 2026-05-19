package com.coursepro.courseshop.repository;

import com.coursepro.courseshop.entity.KnowledgeContentModule;
import com.coursepro.courseshop.entity.KnowledgePage;
import com.coursepro.courseshop.entity.KnowledgePage.Visibility;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface KnowledgePageRepository extends JpaRepository<KnowledgePage, Long> {

    List<KnowledgePage> findAllByOrderByUpdatedAtDesc();

    Optional<KnowledgePage> findBySlug(String slug);

    @Query("SELECT k FROM KnowledgePage k WHERE k.visibility = 'PUBLIC' ORDER BY k.publishedAt DESC")
    List<KnowledgePage> findAllPublishedPublic();

    @Query("SELECT k FROM KnowledgePage k WHERE k.visibility IN ('PUBLIC', 'AUTHENTICATED_GENERAL') ORDER BY k.publishedAt DESC")
    List<KnowledgePage> findAllPublished();

    @Query("SELECT k FROM KnowledgePage k WHERE k.slug = :slug AND k.visibility IN ('PUBLIC', 'AUTHENTICATED_GENERAL')")
    Optional<KnowledgePage> findPublishedBySlug(@Param("slug") String slug);

    List<KnowledgePage> findByVisibilityInOrderByPublishedAtDesc(List<Visibility> visibilities);

    List<KnowledgePage> findByVisibilityInAndContentModuleOrderByTitleAsc(
            List<Visibility> visibilities,
            KnowledgeContentModule contentModule);

    long countByVisibilityInAndContentModule(List<Visibility> visibilities, KnowledgeContentModule contentModule);

    Optional<KnowledgePage> findBySlugAndVisibilityIn(String slug, List<Visibility> visibilities);
}
