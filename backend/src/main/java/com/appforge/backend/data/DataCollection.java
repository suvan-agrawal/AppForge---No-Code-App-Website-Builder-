package com.appforge.backend.data;

import java.time.Instant;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

/** A user-defined "table" of a project, e.g. "tasks" with fields title (text) and done (boolean). */
@Entity
@Table(name = "data_collections", uniqueConstraints = @UniqueConstraint(columnNames = { "project_id", "name" }))
public class DataCollection {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "project_id", nullable = false)
    private Long projectId;

    // Key used by components to bind to this collection, e.g. "tasks"
    @Column(nullable = false, length = 30)
    private String name;

    // JSON array: [{"name":"title","type":"text"}, ...]
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false)
    private String fields;

    @Column(nullable = false)
    private Instant updatedAt = Instant.now();

    protected DataCollection() {
    }

    public DataCollection(Long projectId, String name, String fields) {
        this.projectId = projectId;
        this.name = name;
        this.fields = fields;
    }

    public void update(String name, String fields) {
        this.name = name;
        this.fields = fields;
        this.updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public Long getProjectId() { return projectId; }
    public String getName() { return name; }
    public String getFields() { return fields; }
    public Instant getUpdatedAt() { return updatedAt; }
}
