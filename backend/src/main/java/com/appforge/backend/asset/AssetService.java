package com.appforge.backend.asset;

import java.security.SecureRandom;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.appforge.backend.common.ApiException;
import com.appforge.backend.project.ProjectRepository;

@Service
public class AssetService {

    static final int MAX_BYTES = 3 * 1024 * 1024;
    static final int MAX_ASSETS_PER_PROJECT = 40;
    private static final String ID_CHARS = "abcdefghijklmnopqrstuvwxyz0123456789";

    private final AssetRepository assets;
    private final ProjectRepository projects;
    private final SecureRandom random = new SecureRandom();

    public AssetService(AssetRepository assets, ProjectRepository projects) {
        this.assets = assets;
        this.projects = projects;
    }

    @Transactional
    public String upload(long userId, long projectId, byte[] bytes) {
        projects.findByIdAndOwnerId(projectId, userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Project not found"));
        if (bytes.length == 0 || bytes.length > MAX_BYTES) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Image must be between 1 byte and 3 MB");
        }
        String type = sniff(bytes);
        if (type == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Only PNG, JPEG, GIF or WebP images are allowed");
        }
        if (assets.countByProjectId(projectId) >= MAX_ASSETS_PER_PROJECT) {
            throw new ApiException(HttpStatus.CONFLICT, "Image limit reached (" + MAX_ASSETS_PER_PROJECT + ")");
        }
        String id = randomId();
        assets.save(new Asset(id, projectId, type, bytes));
        return id;
    }

    @Transactional(readOnly = true)
    public Asset get(String id) {
        return assets.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Image not found"));
    }

    @Transactional
    public void deleteAllForProject(long projectId) {
        assets.deleteByProjectId(projectId);
    }

    /** The type comes from the file's own first bytes, never from what the client claims (SVG is refused: it can carry scripts). */
    static String sniff(byte[] b) {
        if (b.length >= 8 && (b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G') {
            return "image/png";
        }
        if (b.length >= 3 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) {
            return "image/jpeg";
        }
        if (b.length >= 6 && b[0] == 'G' && b[1] == 'I' && b[2] == 'F' && b[3] == '8') {
            return "image/gif";
        }
        if (b.length >= 12 && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') {
            return "image/webp";
        }
        return null;
    }

    private String randomId() {
        StringBuilder sb = new StringBuilder(24);
        for (int i = 0; i < 24; i++) {
            sb.append(ID_CHARS.charAt(random.nextInt(ID_CHARS.length())));
        }
        return sb.toString();
    }
}
