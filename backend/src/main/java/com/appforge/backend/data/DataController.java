package com.appforge.backend.data;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.appforge.backend.data.DataDtos.CollectionRequest;
import com.appforge.backend.data.DataDtos.CollectionResponse;
import com.appforge.backend.data.DataDtos.RecordRequest;
import com.appforge.backend.data.DataDtos.RecordResponse;

import jakarta.validation.Valid;

/** Owner-only API used by the builder. Public access for published sites comes with the publish step. */
@RestController
@RequestMapping("/api/projects/{projectId}/collections")
public class DataController {

    private final DataService service;

    public DataController(DataService service) {
        this.service = service;
    }

    private static long uid(Jwt jwt) {
        return Long.parseLong(jwt.getSubject());
    }

    @GetMapping
    public List<CollectionResponse> list(@AuthenticationPrincipal Jwt jwt, @PathVariable long projectId) {
        return service.listCollections(uid(jwt), projectId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CollectionResponse create(@AuthenticationPrincipal Jwt jwt, @PathVariable long projectId,
            @Valid @RequestBody CollectionRequest req) {
        return service.createCollection(uid(jwt), projectId, req);
    }

    @PutMapping("/{collectionId}")
    public CollectionResponse update(@AuthenticationPrincipal Jwt jwt, @PathVariable long projectId,
            @PathVariable long collectionId, @Valid @RequestBody CollectionRequest req) {
        return service.updateCollection(uid(jwt), projectId, collectionId, req);
    }

    @DeleteMapping("/{collectionId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal Jwt jwt, @PathVariable long projectId,
            @PathVariable long collectionId) {
        service.deleteCollection(uid(jwt), projectId, collectionId);
    }

    @GetMapping("/{collectionId}/records")
    public List<RecordResponse> listRecords(@AuthenticationPrincipal Jwt jwt, @PathVariable long projectId,
            @PathVariable long collectionId) {
        return service.listRecords(uid(jwt), projectId, collectionId);
    }

    @PostMapping("/{collectionId}/records")
    @ResponseStatus(HttpStatus.CREATED)
    public RecordResponse createRecord(@AuthenticationPrincipal Jwt jwt, @PathVariable long projectId,
            @PathVariable long collectionId, @Valid @RequestBody RecordRequest req) {
        return service.createRecord(uid(jwt), projectId, collectionId, req);
    }

    @PutMapping("/{collectionId}/records/{recordId}")
    public RecordResponse updateRecord(@AuthenticationPrincipal Jwt jwt, @PathVariable long projectId,
            @PathVariable long collectionId, @PathVariable long recordId, @Valid @RequestBody RecordRequest req) {
        return service.updateRecord(uid(jwt), projectId, collectionId, recordId, req);
    }

    @DeleteMapping("/{collectionId}/records/{recordId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteRecord(@AuthenticationPrincipal Jwt jwt, @PathVariable long projectId,
            @PathVariable long collectionId, @PathVariable long recordId) {
        service.deleteRecord(uid(jwt), projectId, collectionId, recordId);
    }
}
