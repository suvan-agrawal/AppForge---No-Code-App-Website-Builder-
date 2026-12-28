package com.appforge.backend.project;

import java.time.Instant;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import tools.jackson.databind.JsonNode;

public final class ProjectDtos {

    private ProjectDtos() {
    }

    public record ProjectRequest(@NotBlank @Size(max = 100) String name) {
    }

    public record PublishRequest(boolean published) {
    }

    public record ProjectResponse(Long id, String name, String slug, boolean published, Instant createdAt,
            Instant updatedAt) {
        static ProjectResponse of(Project p) {
            return new ProjectResponse(p.getId(), p.getName(), p.getSlug(), p.isPublished(), p.getCreatedAt(),
                    p.getUpdatedAt());
        }
    }

    /** Summary of a page without the (potentially large) content. */
    public record PageSummary(Long id, String name, String path, Instant updatedAt) {
        static PageSummary of(Page p) {
            return new PageSummary(p.getId(), p.getName(), p.getPath(), p.getUpdatedAt());
        }
    }

    public record CreatePageRequest(
            @NotBlank @Size(max = 100) String name,
            @NotBlank @Pattern(regexp = "[a-z0-9-]{1,50}", message = "use lowercase letters, digits and dashes") String path,
            JsonNode content) {
    }

    /** Both fields optional: send only what changed. */
    public record UpdatePageRequest(@Size(min = 1, max = 100) String name, JsonNode content) {
    }

    public record PageResponse(Long id, Long projectId, String name, String path, JsonNode content,
            Instant updatedAt) {
        static PageResponse of(Page p, JsonNode content) {
            return new PageResponse(p.getId(), p.getProjectId(), p.getName(), p.getPath(), content,
                    p.getUpdatedAt());
        }
    }
}
