package com.appforge.backend.asset;

import java.io.IOException;
import java.time.Duration;
import java.util.Map;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.appforge.backend.common.ApiException;

@RestController
public class AssetController {

    private final AssetService service;

    public AssetController(AssetService service) {
        this.service = service;
    }

    /** Owner-only upload. Returns the public URL to put into an image's src. */
    @PostMapping("/api/projects/{projectId}/assets")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, String> upload(@AuthenticationPrincipal Jwt jwt, @PathVariable long projectId,
            @RequestParam("file") MultipartFile file) {
        try {
            String id = service.upload(Long.parseLong(jwt.getSubject()), projectId, file.getBytes());
            return Map.of("url", "/api/assets/" + id);
        } catch (IOException e) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Could not read the uploaded file");
        }
    }

    /** Public: published sites embed these images. Ids are unguessable random strings. */
    @GetMapping("/api/assets/{id}")
    public ResponseEntity<byte[]> download(@PathVariable String id) {
        Asset a = service.get(id);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(a.getContentType()))
                .cacheControl(CacheControl.maxAge(Duration.ofDays(30)).cachePublic().immutable())
                .header("X-Content-Type-Options", "nosniff")
                .header("Content-Security-Policy", "default-src 'none'; sandbox")
                .body(a.getData());
    }
}
