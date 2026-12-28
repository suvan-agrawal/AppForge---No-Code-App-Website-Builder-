package com.appforge.backend.project;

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

import com.appforge.backend.project.ProjectDtos.CreatePageRequest;
import com.appforge.backend.project.ProjectDtos.PageResponse;
import com.appforge.backend.project.ProjectDtos.PageSummary;
import com.appforge.backend.project.ProjectDtos.ProjectRequest;
import com.appforge.backend.project.ProjectDtos.ProjectResponse;
import com.appforge.backend.project.ProjectDtos.PublishRequest;
import com.appforge.backend.project.ProjectDtos.UpdatePageRequest;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/projects")
public class ProjectController {

    private final ProjectService service;

    public ProjectController(ProjectService service) {
        this.service = service;
    }

    private static long uid(Jwt jwt) {
        return Long.parseLong(jwt.getSubject());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ProjectResponse create(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ProjectRequest req) {
        return service.create(uid(jwt), req);
    }

    @GetMapping
    public List<ProjectResponse> list(@AuthenticationPrincipal Jwt jwt) {
        return service.list(uid(jwt));
    }

    @GetMapping("/{projectId}")
    public ProjectResponse get(@AuthenticationPrincipal Jwt jwt, @PathVariable long projectId) {
        return service.get(uid(jwt), projectId);
    }

    @PutMapping("/{projectId}")
    public ProjectResponse rename(@AuthenticationPrincipal Jwt jwt, @PathVariable long projectId,
            @Valid @RequestBody ProjectRequest req) {
        return service.rename(uid(jwt), projectId, req);
    }

    @PutMapping("/{projectId}/published")
    public ProjectResponse setPublished(@AuthenticationPrincipal Jwt jwt, @PathVariable long projectId,
            @RequestBody PublishRequest req) {
        return service.setPublished(uid(jwt), projectId, req.published());
    }

    @DeleteMapping("/{projectId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal Jwt jwt, @PathVariable long projectId) {
        service.delete(uid(jwt), projectId);
    }

    @GetMapping("/{projectId}/pages")
    public List<PageSummary> listPages(@AuthenticationPrincipal Jwt jwt, @PathVariable long projectId) {
        return service.listPages(uid(jwt), projectId);
    }

    @PostMapping("/{projectId}/pages")
    @ResponseStatus(HttpStatus.CREATED)
    public PageResponse createPage(@AuthenticationPrincipal Jwt jwt, @PathVariable long projectId,
            @Valid @RequestBody CreatePageRequest req) {
        return service.createPage(uid(jwt), projectId, req);
    }

    @GetMapping("/{projectId}/pages/{pageId}")
    public PageResponse getPage(@AuthenticationPrincipal Jwt jwt, @PathVariable long projectId,
            @PathVariable long pageId) {
        return service.getPage(uid(jwt), projectId, pageId);
    }

    @PutMapping("/{projectId}/pages/{pageId}")
    public PageResponse updatePage(@AuthenticationPrincipal Jwt jwt, @PathVariable long projectId,
            @PathVariable long pageId, @Valid @RequestBody UpdatePageRequest req) {
        return service.updatePage(uid(jwt), projectId, pageId, req);
    }

    @DeleteMapping("/{projectId}/pages/{pageId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deletePage(@AuthenticationPrincipal Jwt jwt, @PathVariable long projectId,
            @PathVariable long pageId) {
        service.deletePage(uid(jwt), projectId, pageId);
    }
}
