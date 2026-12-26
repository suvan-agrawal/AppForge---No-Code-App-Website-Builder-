package com.appforge.backend.project;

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

@Entity
@Table(name = "pages", uniqueConstraints = @UniqueConstraint(columnNames = { "project_id", "path" }))
public class Page {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "project_id", nullable = false)
    private Long projectId;

    @Column(nullable = false, length = 100)
    private String name;

    // URL part inside the site, e.g. "home" or "about"
    @Column(nullable = false, length = 50)
    private String path;

    // The whole canvas as a JSON tree. jsonb on PostgreSQL, json on H2.
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false)
    private String content;

    @Column(nullable = false)
    private Instant updatedAt = Instant.now();

    protected Page() {
    }

    public Page(Long projectId, String name, String path, String content) {
        this.projectId = projectId;
        this.name = name;
        this.path = path;
        this.content = content;
    }

    public void update(String name, String content) {
        if (name != null) {
            this.name = name;
        }
        if (content != null) {
            this.content = content;
        }
        this.updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public Long getProjectId() { return projectId; }
    public String getName() { return name; }
    public String getPath() { return path; }
    public String getContent() { return content; }
    public Instant getUpdatedAt() { return updatedAt; }
}
