package com.appforge.backend.project;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface PageRepository extends JpaRepository<Page, Long> {

    List<Page> findByProjectIdOrderByIdAsc(Long projectId);

    Optional<Page> findByIdAndProjectId(Long id, Long projectId);

    boolean existsByProjectIdAndPath(Long projectId, String path);

    long countByProjectId(Long projectId);

    void deleteByProjectId(Long projectId);
}
