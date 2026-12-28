package com.appforge.backend.publish;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import com.appforge.backend.data.DataCollectionRepository;
import com.appforge.backend.data.DataRecordRepository;
import com.appforge.backend.project.PageRepository;
import com.appforge.backend.project.ProjectRepository;
import com.appforge.backend.user.UserRepository;
import com.jayway.jsonpath.JsonPath;

@SpringBootTest
class PublishTests {

    @Autowired
    WebApplicationContext context;
    @Autowired
    UserRepository users;
    @Autowired
    ProjectRepository projects;
    @Autowired
    PageRepository pages;
    @Autowired
    DataCollectionRepository collections;
    @Autowired
    DataRecordRepository records;

    MockMvc mvc;
    String alice;
    String bob;
    int project;
    String slug;

    @BeforeEach
    void setUp() throws Exception {
        records.deleteAll();
        collections.deleteAll();
        pages.deleteAll();
        projects.deleteAll();
        users.deleteAll();
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        alice = register("alice@example.com");
        bob = register("bob@example.com");
        String body = mvc.perform(as(alice, post("/api/projects")).content("{\"name\":\"Mine\"}"))
                .andReturn().getResponse().getContentAsString();
        project = JsonPath.read(body, "$.id");
        slug = JsonPath.read(body, "$.slug");
        mvc.perform(as(alice, post("/api/projects/" + project + "/collections"))
                .content("{\"name\":\"notes\",\"fields\":[{\"name\":\"title\",\"type\":\"text\"}]}"))
                .andExpect(status().isCreated());
    }

    private String register(String email) throws Exception {
        String body = mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"password123\",\"displayName\":\"T\"}"))
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.token");
    }

    private MockHttpServletRequestBuilder as(String token, MockHttpServletRequestBuilder req) {
        return req.header("Authorization", "Bearer " + token).contentType(MediaType.APPLICATION_JSON);
    }

    private void publish(String token, boolean value) throws Exception {
        mvc.perform(as(token, put("/api/projects/" + project + "/published")).content("{\"published\":" + value + "}"))
                .andExpect(status().isOk());
    }

    private String site() {
        return "/api/public/sites/" + slug;
    }

    @Test
    void newProjectsArePrivate() throws Exception {
        mvc.perform(as(alice, get("/api/projects/" + project))).andExpect(jsonPath("$.published").value(false));
        mvc.perform(get(site())).andExpect(status().isNotFound());
        mvc.perform(get(site() + "/collections/notes/records")).andExpect(status().isNotFound());
        mvc.perform(post(site() + "/collections/notes/records").contentType(MediaType.APPLICATION_JSON)
                .content("{\"data\":{\"title\":\"x\"}}")).andExpect(status().isNotFound());
    }

    @Test
    void onlyOwnerCanPublish() throws Exception {
        mvc.perform(as(bob, put("/api/projects/" + project + "/published")).content("{\"published\":true}"))
                .andExpect(status().isNotFound());
        mvc.perform(put("/api/projects/" + project + "/published").contentType(MediaType.APPLICATION_JSON)
                .content("{\"published\":true}")).andExpect(status().isUnauthorized());
        mvc.perform(get(site())).andExpect(status().isNotFound());
    }

    @Test
    void publishedSiteIsVisibleWithoutLoginAndUnpublishHidesIt() throws Exception {
        mvc.perform(as(alice, post("/api/projects/" + project + "/pages"))
                .content("{\"name\":\"About\",\"path\":\"about\"}")).andExpect(status().isCreated());
        publish(alice, true);
        mvc.perform(get(site())).andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Mine"))
                .andExpect(jsonPath("$.pages", hasSize(2)))
                .andExpect(jsonPath("$.collections[0].name").value("notes"));
        publish(alice, false);
        mvc.perform(get(site())).andExpect(status().isNotFound());
    }

    @Test
    void visitorsCanReadAndAddRecordsButNotChangeThem() throws Exception {
        publish(alice, true);
        mvc.perform(post(site() + "/collections/notes/records").contentType(MediaType.APPLICATION_JSON)
                .content("{\"data\":{\"title\":\"hello\"}}")).andExpect(status().isCreated());
        mvc.perform(get(site() + "/collections/notes/records")).andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].data.title").value("hello"));
        mvc.perform(post(site() + "/collections/notes/records").contentType(MediaType.APPLICATION_JSON)
                .content("{\"data\":{\"nope\":\"x\"}}")).andExpect(status().isBadRequest());
        mvc.perform(get(site() + "/collections/missing/records")).andExpect(status().isNotFound());
        mvc.perform(delete(site() + "/collections/notes/records/1")).andExpect(status().isUnauthorized());
        mvc.perform(put(site() + "/collections/notes/records/1").contentType(MediaType.APPLICATION_JSON)
                .content("{\"data\":{\"title\":\"x\"}}")).andExpect(status().isUnauthorized());
    }

    @Test
    void rateLimiterBlocksBurstsAndResets() {
        long[] now = {0};
        Clock clock = new Clock() {
            public java.time.ZoneId getZone() { return ZoneOffset.UTC; }
            public Clock withZone(java.time.ZoneId z) { return this; }
            public Instant instant() { return Instant.ofEpochMilli(now[0]); }
        };
        RateLimiter limiter = new RateLimiter(clock);
        for (int i = 0; i < RateLimiter.MAX_PER_WINDOW; i++) {
            assertTrue(limiter.tryAcquire("a"));
        }
        assertFalse(limiter.tryAcquire("a"));
        assertTrue(limiter.tryAcquire("b"));
        now[0] = RateLimiter.WINDOW_MS;
        assertTrue(limiter.tryAcquire("a"));
    }
}
