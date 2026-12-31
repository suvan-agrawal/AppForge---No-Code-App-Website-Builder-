package com.appforge.backend.project;

import java.security.SecureRandom;
import java.text.Normalizer;
import java.util.List;
import java.util.Locale;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.appforge.backend.asset.AssetService;
import com.appforge.backend.common.ApiException;
import com.appforge.backend.data.DataService;
import com.appforge.backend.project.ProjectDtos.CreatePageRequest;
import com.appforge.backend.project.ProjectDtos.PageResponse;
import com.appforge.backend.project.ProjectDtos.PageSummary;
import com.appforge.backend.project.ProjectDtos.ProjectRequest;
import com.appforge.backend.project.ProjectDtos.ProjectResponse;
import com.appforge.backend.project.ProjectDtos.UpdatePageRequest;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Service
public class ProjectService {

    static final int MAX_PROJECTS_PER_USER = 20;
    static final int MAX_PAGES_PER_PROJECT = 20;
    static final String EMPTY_PAGE = "{\"type\":\"root\",\"props\":{},\"children\":[]}";

    private static final String SLUG_CHARS = "abcdefghijklmnopqrstuvwxyz0123456789";
    private final SecureRandom random = new SecureRandom();

    private final ProjectRepository projects;
    private final PageRepository pages;
    private final DataService data;
    private final AssetService assets;
    private final ObjectMapper json;

    public ProjectService(ProjectRepository projects, PageRepository pages, DataService data, AssetService assets,
            ObjectMapper json) {
        this.projects = projects;
        this.pages = pages;
        this.data = data;
        this.assets = assets;
        this.json = json;
    }

    // ---------- projects ----------

    @Transactional
    public ProjectResponse create(long userId, ProjectRequest req) {
        if (projects.countByOwnerId(userId) >= MAX_PROJECTS_PER_USER) {
            throw new ApiException(HttpStatus.CONFLICT, "Project limit reached (" + MAX_PROJECTS_PER_USER + ")");
        }
        String name = req.name().trim();
        Project project = projects.save(new Project(userId, name, uniqueSlug(name)));
        pages.save(new Page(project.getId(), "Home", "home", EMPTY_PAGE));
        return ProjectResponse.of(project);
    }

    @Transactional(readOnly = true)
    public List<ProjectResponse> list(long userId) {
        return projects.findByOwnerIdOrderByUpdatedAtDesc(userId).stream().map(ProjectResponse::of).toList();
    }

    @Transactional(readOnly = true)
    public ProjectResponse get(long userId, long projectId) {
        return ProjectResponse.of(owned(userId, projectId));
    }

    @Transactional
    public ProjectResponse rename(long userId, long projectId, ProjectRequest req) {
        Project project = owned(userId, projectId);
        project.rename(req.name().trim());
        return ProjectResponse.of(project);
    }

    @Transactional
    public ProjectResponse setPublished(long userId, long projectId, boolean published) {
        Project project = owned(userId, projectId);
        project.setPublished(published);
        return ProjectResponse.of(project);
    }

    @Transactional
    public void delete(long userId, long projectId) {
        Project project = owned(userId, projectId);
        pages.deleteByProjectId(project.getId());
        data.deleteAllForProject(project.getId());
        assets.deleteAllForProject(project.getId());
        projects.delete(project);
    }

    // ---------- pages ----------

    @Transactional(readOnly = true)
    public List<PageSummary> listPages(long userId, long projectId) {
        owned(userId, projectId);
        return pages.findByProjectIdOrderByIdAsc(projectId).stream().map(PageSummary::of).toList();
    }

    @Transactional
    public PageResponse createPage(long userId, long projectId, CreatePageRequest req) {
        owned(userId, projectId);
        if (pages.countByProjectId(projectId) >= MAX_PAGES_PER_PROJECT) {
            throw new ApiException(HttpStatus.CONFLICT, "Page limit reached (" + MAX_PAGES_PER_PROJECT + ")");
        }
        if (pages.existsByProjectIdAndPath(projectId, req.path())) {
            throw new ApiException(HttpStatus.CONFLICT, "A page with this path already exists");
        }
        String content = EMPTY_PAGE;
        if (req.content() != null) {
            PageContentValidator.validate(req.content());
            content = req.content().toString();
        }
        try {
            Page page = pages.saveAndFlush(new Page(projectId, req.name().trim(), req.path(), content));
            return toResponse(page);
        } catch (DataIntegrityViolationException e) {
            // two requests raced past the exists-check; the DB unique constraint is the real guard
            throw new ApiException(HttpStatus.CONFLICT, "A page with this path already exists");
        }
    }

    @Transactional(readOnly = true)
    public PageResponse getPage(long userId, long projectId, long pageId) {
        owned(userId, projectId);
        return toResponse(page(projectId, pageId));
    }

    @Transactional
    public PageResponse updatePage(long userId, long projectId, long pageId, UpdatePageRequest req) {
        Project project = owned(userId, projectId);
        Page page = page(projectId, pageId);
        String content = null;
        if (req.content() != null) {
            PageContentValidator.validate(req.content());
            content = req.content().toString();
        }
        page.update(req.name() == null ? null : req.name().trim(), content);
        project.rename(project.getName()); // bumps project.updatedAt so "recent projects" sorts correctly
        return toResponse(page);
    }

    @Transactional
    public void deletePage(long userId, long projectId, long pageId) {
        owned(userId, projectId);
        Page page = page(projectId, pageId);
        if ("home".equals(page.getPath())) {
            throw new ApiException(HttpStatus.CONFLICT, "The home page cannot be deleted");
        }
        pages.delete(page);
    }

    // ---------- helpers ----------

    // 404 (not 403) for other people's projects so ids can't be used to discover what exists
    private Project owned(long userId, long projectId) {
        return projects.findByIdAndOwnerId(projectId, userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Project not found"));
    }

    private Page page(long projectId, long pageId) {
        return pages.findByIdAndProjectId(pageId, projectId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Page not found"));
    }

    private PageResponse toResponse(Page page) {
        JsonNode content = json.readTree(page.getContent());
        return PageResponse.of(page, content);
    }

    private String uniqueSlug(String name) {
        String base = slugify(name);
        String candidate = base;
        while (projects.existsBySlug(candidate)) {
            candidate = base + "-" + randomSuffix(4);
        }
        return candidate;
    }

    static String slugify(String name) {
        String s = Normalizer.normalize(name, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-+|-+$", "");
        if (s.isEmpty()) {
            s = "site";
        }
        return s.length() > 60 ? s.substring(0, 60).replaceAll("-+$", "") : s;
    }

    private String randomSuffix(int len) {
        StringBuilder sb = new StringBuilder(len);
        for (int i = 0; i < len; i++) {
            sb.append(SLUG_CHARS.charAt(random.nextInt(SLUG_CHARS.length())));
        }
        return sb.toString();
    }
}
