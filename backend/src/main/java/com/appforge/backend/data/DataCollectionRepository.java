package com.appforge.backend.data;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface DataCollectionRepository extends JpaRepository<DataCollection, Long> {

    List<DataCollection> findByProjectIdOrderByIdAsc(Long projectId);

    Optional<DataCollection> findByIdAndProjectId(Long id, Long projectId);

    Optional<DataCollection> findByProjectIdAndName(Long projectId, String name);

    boolean existsByProjectIdAndName(Long projectId, String name);

    long countByProjectId(Long projectId);
}
