package com.appforge.backend.project;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ProjectRepository extends JpaRepository<Project, Long> {

    // Always query by owner too, so one user can never load another user's project
    Optional<Project> findByIdAndOwnerId(Long id, Long ownerId);

    List<Project> findByOwnerIdOrderByUpdatedAtDesc(Long ownerId);

    long countByOwnerId(Long ownerId);

    boolean existsBySlug(String slug);

    // Public lookups only ever see published projects
    Optional<Project> findBySlugAndPublishedTrue(String slug);
}
