package com.appforge.backend.data;

import java.time.Instant;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;

/** One row of a collection. The values live in a JSON object keyed by field name. */
@Entity
@Table(name = "data_records", indexes = @Index(columnList = "collection_id"))
public class DataRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "collection_id", nullable = false)
    private Long collectionId;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false)
    private String data;

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    protected DataRecord() {
    }

    public DataRecord(Long collectionId, String data) {
        this.collectionId = collectionId;
        this.data = data;
    }

    public void setData(String data) {
        this.data = data;
    }

    public Long getId() { return id; }
    public Long getCollectionId() { return collectionId; }
    public String getData() { return data; }
    public Instant getCreatedAt() { return createdAt; }
}
