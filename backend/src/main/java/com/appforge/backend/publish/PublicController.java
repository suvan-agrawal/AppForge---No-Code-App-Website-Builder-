package com.appforge.backend.publish;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.appforge.backend.common.ApiException;
import com.appforge.backend.data.DataDtos.PublicCollection;
import com.appforge.backend.data.DataDtos.RecordRequest;
import com.appforge.backend.data.DataDtos.RecordResponse;
import com.appforge.backend.data.DataService;
import com.appforge.backend.project.Page;
import com.appforge.backend.project.PageRepository;
import com.appforge.backend.project.Project;
import com.appforge.backend.project.ProjectRepository;

import jakarta.servlet.http.HttpServletRequest;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * Anonymous API behind /site/{slug}. Every call first checks the project is published, otherwise
 * it answers 404 (never revealing whether a private project exists).
 */
@RestController
@RequestMapping("/api/public/sites/{slug}")
public class PublicController {

    public record PublicPage(String name, String path, JsonNode content) {
    }

    public record PublicSite(String name, String slug, List<PublicPage> pages, List<PublicCollection> collections) {
    }

    private final ProjectRepository projects;
    private final PageRepository pages;
    private final DataService data;
    private final RateLimiter limiter;
    private final ObjectMapper json;

    public PublicController(ProjectRepository projects, PageRepository pages, DataService data, RateLimiter limiter,
            ObjectMapper json) {
        this.projects = projects;
        this.pages = pages;
        this.data = data;
        this.limiter = limiter;
        this.json = json;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public PublicSite site(@PathVariable String slug) {
        Project p = published(slug);
        List<PublicPage> list = pages.findByProjectIdOrderByIdAsc(p.getId()).stream().map(this::toPublic).toList();
        return new PublicSite(p.getName(), p.getSlug(), list, data.publicCollections(p.getId()));
    }

    @GetMapping("/collections/{name}/records")
    public List<RecordResponse> records(@PathVariable String slug, @PathVariable String name) {
        return data.publicRecords(published(slug).getId(), name);
    }

    @PostMapping("/collections/{name}/records")
    @ResponseStatus(HttpStatus.CREATED)
    public RecordResponse add(@PathVariable String slug, @PathVariable String name,
            @RequestBody RecordRequest req, HttpServletRequest http) {
        Project p = published(slug);
        if (!limiter.tryAcquire(http.getRemoteAddr() + "|" + slug)) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "Too many submissions, try again in a minute");
        }
        return data.publicCreateRecord(p.getId(), name, req);
    }

    private Project published(String slug) {
        return projects.findBySlugAndPublishedTrue(slug)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Site not found"));
    }

    private PublicPage toPublic(Page page) {
        return new PublicPage(page.getName(), page.getPath(), json.readTree(page.getContent()));
    }
}
