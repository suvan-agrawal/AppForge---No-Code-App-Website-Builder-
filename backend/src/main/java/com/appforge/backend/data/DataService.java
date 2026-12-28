package com.appforge.backend.data;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.appforge.backend.common.ApiException;
import com.appforge.backend.data.DataDtos.CollectionRequest;
import com.appforge.backend.data.DataDtos.CollectionResponse;
import com.appforge.backend.data.DataDtos.FieldDef;
import com.appforge.backend.data.DataDtos.PublicCollection;
import com.appforge.backend.data.DataDtos.RecordRequest;
import com.appforge.backend.data.DataDtos.RecordResponse;
import com.appforge.backend.project.ProjectRepository;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Service
public class DataService {

    static final int MAX_COLLECTIONS_PER_PROJECT = 10;
    static final int MAX_FIELDS = 15;
    static final int MAX_RECORDS_PER_COLLECTION = 1000;
    static final int MAX_TEXT_CHARS = 1000;
    static final int MAX_RECORD_CHARS = 10_000;

    private final ProjectRepository projects;
    private final DataCollectionRepository collections;
    private final DataRecordRepository records;
    private final ObjectMapper json;

    public DataService(ProjectRepository projects, DataCollectionRepository collections,
            DataRecordRepository records, ObjectMapper json) {
        this.projects = projects;
        this.collections = collections;
        this.records = records;
        this.json = json;
    }

    // ---------- collections ----------

    @Transactional(readOnly = true)
    public List<CollectionResponse> listCollections(long userId, long projectId) {
        owned(userId, projectId);
        return collections.findByProjectIdOrderByIdAsc(projectId).stream().map(this::toResponse).toList();
    }

    @Transactional
    public CollectionResponse createCollection(long userId, long projectId, CollectionRequest req) {
        owned(userId, projectId);
        if (collections.countByProjectId(projectId) >= MAX_COLLECTIONS_PER_PROJECT) {
            throw new ApiException(HttpStatus.CONFLICT, "Collection limit reached (" + MAX_COLLECTIONS_PER_PROJECT + ")");
        }
        if (collections.existsByProjectIdAndName(projectId, req.name())) {
            throw new ApiException(HttpStatus.CONFLICT, "A collection with this name already exists");
        }
        checkFields(req.fields());
        try {
            DataCollection c = collections.saveAndFlush(
                    new DataCollection(projectId, req.name(), json.writeValueAsString(req.fields())));
            return toResponse(c);
        } catch (DataIntegrityViolationException e) {
            throw new ApiException(HttpStatus.CONFLICT, "A collection with this name already exists");
        }
    }

    @Transactional
    public CollectionResponse updateCollection(long userId, long projectId, long collectionId, CollectionRequest req) {
        owned(userId, projectId);
        DataCollection c = collection(projectId, collectionId);
        if (!c.getName().equals(req.name()) && collections.existsByProjectIdAndName(projectId, req.name())) {
            throw new ApiException(HttpStatus.CONFLICT, "A collection with this name already exists");
        }
        checkFields(req.fields());
        c.update(req.name(), json.writeValueAsString(req.fields()));
        return toResponse(c);
    }

    @Transactional
    public void deleteCollection(long userId, long projectId, long collectionId) {
        owned(userId, projectId);
        DataCollection c = collection(projectId, collectionId);
        records.deleteByCollectionId(c.getId());
        collections.delete(c);
    }

    /** Called when a whole project is deleted. */
    @Transactional
    public void deleteAllForProject(long projectId) {
        for (DataCollection c : collections.findByProjectIdOrderByIdAsc(projectId)) {
            records.deleteByCollectionId(c.getId());
            collections.delete(c);
        }
    }

    // ---------- records ----------

    @Transactional(readOnly = true)
    public List<RecordResponse> listRecords(long userId, long projectId, long collectionId) {
        owned(userId, projectId);
        collection(projectId, collectionId);
        return records.findByCollectionIdOrderByIdAsc(collectionId).stream().map(this::toResponse).toList();
    }

    @Transactional
    public RecordResponse createRecord(long userId, long projectId, long collectionId, RecordRequest req) {
        owned(userId, projectId);
        DataCollection c = collection(projectId, collectionId);
        if (records.countByCollectionId(collectionId) >= MAX_RECORDS_PER_COLLECTION) {
            throw new ApiException(HttpStatus.CONFLICT, "Record limit reached (" + MAX_RECORDS_PER_COLLECTION + ")");
        }
        validateRecord(c, req.data());
        return toResponse(records.save(new DataRecord(collectionId, req.data().toString())));
    }

    @Transactional
    public RecordResponse updateRecord(long userId, long projectId, long collectionId, long recordId,
            RecordRequest req) {
        owned(userId, projectId);
        DataCollection c = collection(projectId, collectionId);
        DataRecord r = record(collectionId, recordId);
        validateRecord(c, req.data());
        r.setData(req.data().toString());
        return toResponse(r);
    }

    @Transactional
    public void deleteRecord(long userId, long projectId, long collectionId, long recordId) {
        owned(userId, projectId);
        collection(projectId, collectionId);
        records.delete(record(collectionId, recordId));
    }

    // ---------- public access (the caller has already checked that the project is published) ----------

    @Transactional(readOnly = true)
    public List<PublicCollection> publicCollections(long projectId) {
        return collections.findByProjectIdOrderByIdAsc(projectId).stream()
                .map(c -> new PublicCollection(c.getName(), json.readTree(c.getFields()))).toList();
    }

    @Transactional(readOnly = true)
    public List<RecordResponse> publicRecords(long projectId, String collectionName) {
        DataCollection c = byName(projectId, collectionName);
        return records.findByCollectionIdOrderByIdAsc(c.getId()).stream().map(this::toResponse).toList();
    }

    /** Visitors may only add records (same validation and limits as the owner); never edit or delete. */
    @Transactional
    public RecordResponse publicCreateRecord(long projectId, String collectionName, RecordRequest req) {
        DataCollection c = byName(projectId, collectionName);
        if (records.countByCollectionId(c.getId()) >= MAX_RECORDS_PER_COLLECTION) {
            throw new ApiException(HttpStatus.CONFLICT, "Record limit reached (" + MAX_RECORDS_PER_COLLECTION + ")");
        }
        validateRecord(c, req.data());
        return toResponse(records.save(new DataRecord(c.getId(), req.data().toString())));
    }

    private DataCollection byName(long projectId, String name) {
        return collections.findByProjectIdAndName(projectId, name)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Collection not found"));
    }

    // ---------- validation ----------

    private void checkFields(List<FieldDef> fields) {
        Set<String> seen = new HashSet<>();
        for (FieldDef f : fields) {
            if (!seen.add(f.name().toLowerCase(Locale.ROOT))) {
                throw bad("duplicate field name '" + f.name() + "'");
            }
        }
    }

    /** Only declared fields are allowed and each value must match its field type (null clears a value). */
    private void validateRecord(DataCollection c, JsonNode data) {
        if (!data.isObject()) {
            throw bad("data must be a JSON object");
        }
        if (data.toString().length() > MAX_RECORD_CHARS) {
            throw bad("record is too large");
        }
        Map<String, String> types = new HashMap<>();
        for (JsonNode f : json.readTree(c.getFields())) {
            types.put(f.get("name").asString(), f.get("type").asString());
        }
        for (Map.Entry<String, JsonNode> e : data.properties()) {
            String type = types.get(e.getKey());
            if (type == null) {
                throw bad("unknown field '" + e.getKey() + "'");
            }
            JsonNode v = e.getValue();
            if (v.isNull()) {
                continue;
            }
            boolean ok = switch (type) {
                case "text" -> v.isString() && v.asString().length() <= MAX_TEXT_CHARS;
                case "number" -> v.isNumber();
                case "boolean" -> v.isBoolean();
                case "date" -> v.isString() && isIsoDate(v.asString());
                default -> false;
            };
            if (!ok) {
                throw bad("field '" + e.getKey() + "' must be a valid " + type);
            }
        }
    }

    private static boolean isIsoDate(String s) {
        try {
            LocalDate.parse(s);
            return true;
        } catch (DateTimeParseException ex) {
            return false;
        }
    }

    // ---------- helpers ----------

    private void owned(long userId, long projectId) {
        projects.findByIdAndOwnerId(projectId, userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Project not found"));
    }

    private DataCollection collection(long projectId, long collectionId) {
        return collections.findByIdAndProjectId(collectionId, projectId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Collection not found"));
    }

    private DataRecord record(long collectionId, long recordId) {
        return records.findByIdAndCollectionId(recordId, collectionId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Record not found"));
    }

    private CollectionResponse toResponse(DataCollection c) {
        return CollectionResponse.of(c, json.readTree(c.getFields()), records.countByCollectionId(c.getId()));
    }

    private RecordResponse toResponse(DataRecord r) {
        return RecordResponse.of(r, json.readTree(r.getData()));
    }

    private static ApiException bad(String message) {
        return new ApiException(HttpStatus.BAD_REQUEST, "Invalid data: " + message);
    }
}
