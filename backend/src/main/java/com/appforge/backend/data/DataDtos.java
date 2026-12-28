package com.appforge.backend.data;

import java.time.Instant;
import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import tools.jackson.databind.JsonNode;

public final class DataDtos {

    static final String NAME_REGEX = "[a-zA-Z][a-zA-Z0-9_]{0,29}";
    static final String NAME_MESSAGE = "start with a letter; use letters, digits and underscores (max 30)";

    private DataDtos() {
    }

    public record FieldDef(
            @NotBlank @Pattern(regexp = NAME_REGEX, message = NAME_MESSAGE) String name,
            @NotBlank @Pattern(regexp = "text|number|boolean|date", message = "type must be text, number, boolean or date") String type) {
    }

    public record CollectionRequest(
            @NotBlank @Pattern(regexp = NAME_REGEX, message = NAME_MESSAGE) String name,
            @NotEmpty @Size(max = DataService.MAX_FIELDS) List<@Valid @NotNull FieldDef> fields) {
    }

    public record CollectionResponse(Long id, Long projectId, String name, JsonNode fields, long recordCount,
            Instant updatedAt) {
        static CollectionResponse of(DataCollection c, JsonNode fields, long recordCount) {
            return new CollectionResponse(c.getId(), c.getProjectId(), c.getName(), fields, recordCount,
                    c.getUpdatedAt());
        }
    }

    /** What a visitor of a published site needs to know about a collection. */
    public record PublicCollection(String name, JsonNode fields) {
    }

    public record RecordRequest(@NotNull JsonNode data) {
    }

    public record RecordResponse(Long id, JsonNode data, Instant createdAt) {
        static RecordResponse of(DataRecord r, JsonNode data) {
            return new RecordResponse(r.getId(), data, r.getCreatedAt());
        }
    }
}
