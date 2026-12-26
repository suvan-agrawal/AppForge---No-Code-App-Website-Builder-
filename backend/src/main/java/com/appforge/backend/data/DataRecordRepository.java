package com.appforge.backend.data;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface DataRecordRepository extends JpaRepository<DataRecord, Long> {

    List<DataRecord> findByCollectionIdOrderByIdAsc(Long collectionId);

    Optional<DataRecord> findByIdAndCollectionId(Long id, Long collectionId);

    long countByCollectionId(Long collectionId);

    void deleteByCollectionId(Long collectionId);
}
