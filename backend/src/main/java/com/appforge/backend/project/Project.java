package com.appforge.backend.project;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "projects")
public class Project {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long ownerId;

    @Column(nullable = false, length = 100)
    private String name;

    // Used later for the public URL /site/{slug}
    @Column(nullable = false, unique = true, length = 80)
    private String slug;

    // The default lets "ddl-auto=update" add this column to a table that already has rows
    @Column(nullable = false, columnDefinition = "boolean not null default false")
    private boolean published;

    @Column(nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(nullable = false)
    private Instant updatedAt = Instant.now();

    protected Project() {
    }

    public Project(Long ownerId, String name, String slug) {
        this.ownerId = ownerId;
        this.name = name;
        this.slug = slug;
    }

    public void rename(String newName) {
        this.name = newName;
        this.updatedAt = Instant.now();
    }

    public void setPublished(boolean published) {
        this.published = published;
    }

    public boolean isPublished() { return published; }
    public Long getId() { return id; }
    public Long getOwnerId() { return ownerId; }
    public String getName() { return name; }
    public String getSlug() { return slug; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
