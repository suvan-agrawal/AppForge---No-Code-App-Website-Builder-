package com.appforge.backend.asset;

import org.springframework.data.jpa.repository.JpaRepository;

public interface AssetRepository extends JpaRepository<Asset, String> {

    long countByProjectId(Long projectId);

    void deleteByProjectId(Long projectId);
}
