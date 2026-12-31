package com.appforge.backend.asset;

import java.time.Instant;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** An image a user uploaded from their device. Stored in the database so no file system setup is needed. */
@Entity
@Table(name = "assets")
public class Asset {

    @Id
    @Column(length = 32)
    private String id;

    @Column(name = "project_id", nullable = false)
    private Long projectId;

    @Column(nullable = false, length = 50)
    private String contentType;

    @JdbcTypeCode(SqlTypes.VARBINARY)
    @Column(nullable = false, length = AssetService.MAX_BYTES)
    private byte[] data;

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    protected Asset() {
    }

    public Asset(String id, Long projectId, String contentType, byte[] data) {
        this.id = id;
        this.projectId = projectId;
        this.contentType = contentType;
        this.data = data;
    }

    public String getId() { return id; }
    public Long getProjectId() { return projectId; }
    public String getContentType() { return contentType; }
    public byte[] getData() { return data; }
}
