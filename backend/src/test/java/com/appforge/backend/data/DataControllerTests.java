package com.appforge.backend.data;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import com.appforge.backend.project.PageRepository;
import com.appforge.backend.project.ProjectRepository;
import com.appforge.backend.user.UserRepository;
import com.jayway.jsonpath.JsonPath;

@SpringBootTest
class DataControllerTests {

    private static final String TASKS = "{\"name\":\"tasks\",\"fields\":[{\"name\":\"title\",\"type\":\"text\"},"
            + "{\"name\":\"done\",\"type\":\"boolean\"},{\"name\":\"hours\",\"type\":\"number\"},"
            + "{\"name\":\"due\",\"type\":\"date\"}]}";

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

    private String base() {
        return "/api/projects/" + project + "/collections";
    }

    private int createTasks() throws Exception {
        String body = mvc.perform(as(alice, post(base())).content(TASKS))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.id");
    }

    @Test
    void requiresLogin() throws Exception {
        mvc.perform(get(base())).andExpect(status().isUnauthorized());
    }

    @Test
    void createListUpdateAndDeleteCollection() throws Exception {
        int id = createTasks();
        mvc.perform(as(alice, get(base())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].name").value("tasks"))
                .andExpect(jsonPath("$[0].fields", hasSize(4)))
                .andExpect(jsonPath("$[0].recordCount").value(0));

        mvc.perform(as(alice, put(base() + "/" + id))
                        .content("{\"name\":\"todos\",\"fields\":[{\"name\":\"title\",\"type\":\"text\"}]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("todos"))
                .andExpect(jsonPath("$.fields", hasSize(1)));

        mvc.perform(as(alice, delete(base() + "/" + id))).andExpect(status().isNoContent());
        mvc.perform(as(alice, get(base()))).andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void rejectsBadCollections() throws Exception {
        createTasks();
        mvc.perform(as(alice, post(base())).content(TASKS)).andExpect(status().isConflict());
        mvc.perform(as(alice, post(base())).content("{\"name\":\"1bad\",\"fields\":[{\"name\":\"a\",\"type\":\"text\"}]}"))
                .andExpect(status().isBadRequest());
        mvc.perform(as(alice, post(base())).content("{\"name\":\"x\",\"fields\":[]}"))
                .andExpect(status().isBadRequest());
        mvc.perform(as(alice, post(base())).content("{\"name\":\"x\",\"fields\":[{\"name\":\"a\",\"type\":\"blob\"}]}"))
                .andExpect(status().isBadRequest());
        mvc.perform(as(alice, post(base()))
                        .content("{\"name\":\"y\",\"fields\":[{\"name\":\"a\",\"type\":\"text\"},{\"name\":\"A\",\"type\":\"number\"}]}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void recordCrudAndTypeValidation() throws Exception {
        int c = createTasks();
        String recs = base() + "/" + c + "/records";
        String body = mvc.perform(as(alice, post(recs))
                        .content("{\"data\":{\"title\":\"Buy milk\",\"done\":false,\"hours\":1.5,\"due\":\"2026-01-31\"}}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.title").value("Buy milk"))
                .andReturn().getResponse().getContentAsString();
        int rid = JsonPath.read(body, "$.id");

        mvc.perform(as(alice, put(recs + "/" + rid)).content("{\"data\":{\"title\":\"Buy oat milk\",\"done\":true}}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.done").value(true));
        mvc.perform(as(alice, get(recs)))
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].data.title").value("Buy oat milk"));
        mvc.perform(as(alice, get(base()))).andExpect(jsonPath("$[0].recordCount").value(1));

        // wrong types, unknown field, bad date, not an object
        mvc.perform(as(alice, post(recs)).content("{\"data\":{\"hours\":\"lots\"}}")).andExpect(status().isBadRequest());
        mvc.perform(as(alice, post(recs)).content("{\"data\":{\"done\":\"yes\"}}")).andExpect(status().isBadRequest());
        mvc.perform(as(alice, post(recs)).content("{\"data\":{\"nope\":1}}")).andExpect(status().isBadRequest());
        mvc.perform(as(alice, post(recs)).content("{\"data\":{\"due\":\"31/01/2026\"}}")).andExpect(status().isBadRequest());
        mvc.perform(as(alice, post(recs)).content("{\"data\":[1]}")).andExpect(status().isBadRequest());

        mvc.perform(as(alice, delete(recs + "/" + rid))).andExpect(status().isNoContent());
        mvc.perform(as(alice, get(recs))).andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void otherUsersGetNotFound() throws Exception {
        int c = createTasks();
        mvc.perform(as(bob, get(base()))).andExpect(status().isNotFound());
        mvc.perform(as(bob, get(base() + "/" + c + "/records"))).andExpect(status().isNotFound());
        mvc.perform(as(bob, post(base() + "/" + c + "/records")).content("{\"data\":{}}"))
                .andExpect(status().isNotFound());
        mvc.perform(as(bob, delete(base() + "/" + c))).andExpect(status().isNotFound());
    }

    @Test
    void deletingProjectRemovesItsData() throws Exception {
        int c = createTasks();
        mvc.perform(as(alice, post(base() + "/" + c + "/records")).content("{\"data\":{\"title\":\"x\"}}"))
                .andExpect(status().isCreated());
        mvc.perform(as(alice, delete("/api/projects/" + project))).andExpect(status().isNoContent());
        org.junit.jupiter.api.Assertions.assertEquals(0, collections.count());
        org.junit.jupiter.api.Assertions.assertEquals(0, records.count());
    }
}
