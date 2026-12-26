package com.appforge.backend.project;

import static org.hamcrest.Matchers.hasSize;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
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
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import com.appforge.backend.user.UserRepository;
import com.jayway.jsonpath.JsonPath;

@SpringBootTest
class ProjectControllerTests {

    @Autowired
    WebApplicationContext context;
    @Autowired
    UserRepository users;
    @Autowired
    ProjectRepository projects;
    @Autowired
    PageRepository pages;
    @Autowired
    JdbcTemplate jdbc;

    MockMvc mvc;
    String alice;
    String bob;

    @BeforeEach
    void setUp() throws Exception {
        pages.deleteAll();
        projects.deleteAll();
        users.deleteAll();
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        alice = register("alice@example.com");
        bob = register("bob@example.com");
    }

    // ---------- helpers ----------

    private String register(String email) throws Exception {
        String body = mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"password123\",\"displayName\":\"T\"}"))
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.token");
    }

    private MockHttpServletRequestBuilder as(String token, MockHttpServletRequestBuilder req) {
        return req.header("Authorization", "Bearer " + token).contentType(MediaType.APPLICATION_JSON);
    }

    private int createProject(String token, String name) throws Exception {
        String body = mvc.perform(as(token, post("/api/projects")).content("{\"name\":\"" + name + "\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.id");
    }

    private int homePageId(String token, int projectId) throws Exception {
        String body = mvc.perform(as(token, get("/api/projects/" + projectId + "/pages")))
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$[0].id");
    }

    // ---------- projects ----------

    @Test
    void projectsRequireLogin() throws Exception {
        mvc.perform(get("/api/projects")).andExpect(status().isUnauthorized());
    }

    @Test
    void createProjectMakesSlugAndDefaultHomePage() throws Exception {
        mvc.perform(as(alice, post("/api/projects")).content("{\"name\":\"My Café Menu!\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.slug").value("my-cafe-menu"));

        int id = createProject(alice, "My Café Menu!"); // same name again -> slug must stay unique
        String slug = JsonPath.read(mvc.perform(as(alice, get("/api/projects/" + id))).andReturn()
                .getResponse().getContentAsString(), "$.slug");
        assertTrue(slug.startsWith("my-cafe-menu-") && slug.length() > "my-cafe-menu-".length());

        mvc.perform(as(alice, get("/api/projects/" + id + "/pages")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].path").value("home"));
    }

    @Test
    void blankProjectNameIsRejected() throws Exception {
        mvc.perform(as(alice, post("/api/projects")).content("{\"name\":\"  \"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.name").exists());
    }

    @Test
    void usersOnlySeeAndTouchTheirOwnProjects() throws Exception {
        int aliceProject = createProject(alice, "Alice Site");
        createProject(bob, "Bob Site");

        mvc.perform(as(alice, get("/api/projects")))
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].name").value("Alice Site"));

        // Bob guessing Alice's id gets 404 everywhere
        mvc.perform(as(bob, get("/api/projects/" + aliceProject))).andExpect(status().isNotFound());
        mvc.perform(as(bob, put("/api/projects/" + aliceProject)).content("{\"name\":\"hacked\"}"))
                .andExpect(status().isNotFound());
        mvc.perform(as(bob, delete("/api/projects/" + aliceProject))).andExpect(status().isNotFound());
        mvc.perform(as(bob, get("/api/projects/" + aliceProject + "/pages"))).andExpect(status().isNotFound());

        int alicePage = homePageId(alice, aliceProject);
        mvc.perform(as(bob, get("/api/projects/" + aliceProject + "/pages/" + alicePage)))
                .andExpect(status().isNotFound());
        mvc.perform(as(bob, put("/api/projects/" + aliceProject + "/pages/" + alicePage))
                        .content("{\"content\":{\"type\":\"root\"}}"))
                .andExpect(status().isNotFound());
    }

    @Test
    void renameAndDeleteProjectCascadesToPages() throws Exception {
        int id = createProject(alice, "Old Name");
        mvc.perform(as(alice, put("/api/projects/" + id)).content("{\"name\":\"New Name\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("New Name"));

        mvc.perform(as(alice, delete("/api/projects/" + id))).andExpect(status().isNoContent());
        mvc.perform(as(alice, get("/api/projects/" + id))).andExpect(status().isNotFound());
        assertEquals(0, pages.count());
    }

    // ---------- pages ----------

    @Test
    void savedCanvasComesBackExactlyAndIsStoredAsRealJson() throws Exception {
        int project = createProject(alice, "Portfolio");
        int page = homePageId(alice, project);
        String canvas = "{\"type\":\"root\",\"props\":{},\"children\":["
                + "{\"type\":\"navbar\",\"props\":{\"links\":[\"Home\",\"About\"],\"sticky\":true}},"
                + "{\"type\":\"text\",\"props\":{\"value\":\"Hello \\\"world\\\" é 😀\"}}]}";

        mvc.perform(as(alice, put("/api/projects/" + project + "/pages/" + page))
                        .content("{\"content\":" + canvas + "}"))
                .andExpect(status().isOk());

        mvc.perform(as(alice, get("/api/projects/" + project + "/pages/" + page)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.children", hasSize(2)))
                .andExpect(jsonPath("$.content.children[0].props.links[1]").value("About"))
                .andExpect(jsonPath("$.content.children[0].props.sticky").value(true))
                .andExpect(jsonPath("$.content.children[1].props.value").value("Hello \"world\" é 😀"));

        // In the database the column must hold a JSON object, not a JSON-encoded string
        String stored = jdbc.queryForObject("SELECT content FROM pages WHERE id = ?", String.class, page);
        assertTrue(stored.trim().startsWith("{"), "stored value was: " + stored);
    }

    @Test
    void invalidContentIsRejected() throws Exception {
        int project = createProject(alice, "Site");
        int page = homePageId(alice, project);
        String url = "/api/projects/" + project + "/pages/" + page;

        String[] bad = {
                "[]",                                                      // not an object
                "{\"props\":{}}",                                          // no type
                "{\"type\":\"root\",\"children\":{}}",                     // children not an array
                "{\"type\":\"root\",\"props\":[]}",                        // props not an object
                "{\"type\":\"root\",\"children\":[\"text\"]}",             // child not an object
        };
        for (String content : bad) {
            mvc.perform(as(alice, put(url)).content("{\"content\":" + content + "}"))
                    .andExpect(status().isBadRequest());
        }

        // nesting deeper than the limit
        StringBuilder deep = new StringBuilder();
        for (int i = 0; i < PageContentValidator.MAX_DEPTH + 1; i++) {
            deep.append("{\"type\":\"box\",\"children\":[");
        }
        deep.append("{\"type\":\"text\"}");
        deep.append("]}".repeat(PageContentValidator.MAX_DEPTH + 1));
        mvc.perform(as(alice, put(url)).content("{\"content\":" + deep + "}"))
                .andExpect(status().isBadRequest());

        mvc.perform(as(alice, put(url)).content("{not json"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Malformed JSON request body"));
    }

    @Test
    void createPageChecksPathFormatAndDuplicates() throws Exception {
        int project = createProject(alice, "Site");
        String url = "/api/projects/" + project + "/pages";

        mvc.perform(as(alice, post(url)).content("{\"name\":\"About\",\"path\":\"about\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.content.type").value("root"));

        mvc.perform(as(alice, post(url)).content("{\"name\":\"About 2\",\"path\":\"about\"}"))
                .andExpect(status().isConflict());

        mvc.perform(as(alice, post(url)).content("{\"name\":\"Bad\",\"path\":\"../etc/passwd\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.path").exists());

        mvc.perform(as(alice, get(url))).andExpect(jsonPath("$", hasSize(2)));
    }

    @Test
    void homePageCannotBeDeletedButOthersCan() throws Exception {
        int project = createProject(alice, "Site");
        int home = homePageId(alice, project);
        String url = "/api/projects/" + project + "/pages/";

        mvc.perform(as(alice, delete(url + home))).andExpect(status().isConflict());

        String body = mvc.perform(as(alice, post("/api/projects/" + project + "/pages"))
                        .content("{\"name\":\"Contact\",\"path\":\"contact\"}"))
                .andReturn().getResponse().getContentAsString();
        int contact = JsonPath.read(body, "$.id");
        mvc.perform(as(alice, delete(url + contact))).andExpect(status().isNoContent());
        mvc.perform(as(alice, get(url + contact))).andExpect(status().isNotFound());
    }

    @Test
    void pageFromAnotherProjectIsNotReachableThroughMyProject() throws Exception {
        int p1 = createProject(alice, "One");
        int p2 = createProject(alice, "Two");
        int pageOfP2 = homePageId(alice, p2);
        mvc.perform(as(alice, get("/api/projects/" + p1 + "/pages/" + pageOfP2)))
                .andExpect(status().isNotFound());
    }

    @Test
    void slugify() {
        assertEquals("my-cafe-menu", ProjectService.slugify("My Café Menu!"));
        assertEquals("site", ProjectService.slugify("!!!"));
        assertEquals("a-b", ProjectService.slugify("  a   b  "));
        assertTrue(ProjectService.slugify("x".repeat(200)).length() <= 60);
    }
}
