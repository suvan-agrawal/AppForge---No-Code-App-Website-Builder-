package com.appforge.backend.asset;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockMultipartHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import com.appforge.backend.data.DataCollectionRepository;
import com.appforge.backend.data.DataRecordRepository;
import com.appforge.backend.project.PageRepository;
import com.appforge.backend.project.ProjectRepository;
import com.appforge.backend.user.UserRepository;
import com.jayway.jsonpath.JsonPath;

@SpringBootTest
class AssetTests {

    private static final byte[] PNG = { (byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 1, 2, 3 };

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
    @Autowired
    AssetRepository assets;

    MockMvc mvc;
    String alice;
    String bob;
    int project;

    @BeforeEach
    void setUp() throws Exception {
        assets.deleteAll();
        records.deleteAll();
        collections.deleteAll();
        pages.deleteAll();
        projects.deleteAll();
        users.deleteAll();
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        alice = register("alice@example.com");
        bob = register("bob@example.com");
        String body = mvc.perform(post("/api/projects").header("Authorization", "Bearer " + alice)
                .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"Mine\"}"))
                .andReturn().getResponse().getContentAsString();
        project = JsonPath.read(body, "$.id");
    }

    private String register(String email) throws Exception {
        String body = mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"password\":\"password123\",\"displayName\":\"T\"}"))
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.token");
    }

    private MockMultipartHttpServletRequestBuilder upload(byte[] bytes) {
        return multipart("/api/projects/" + project + "/assets")
                .file(new MockMultipartFile("file", "a.png", "image/png", bytes));
    }

    @Test
    void ownerUploadsAndAnyoneCanReadTheImage() throws Exception {
        String body = mvc.perform(upload(PNG).header("Authorization", "Bearer " + alice))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.url").exists())
                .andReturn().getResponse().getContentAsString();
        String url = JsonPath.read(body, "$.url");
        mvc.perform(get(url)).andExpect(status().isOk()).andExpect(content().contentType("image/png"))
                .andExpect(content().bytes(PNG));
    }

    @Test
    void nonImagesAndOtherUsersAreRejected() throws Exception {
        mvc.perform(upload("<svg onload=alert(1)></svg>".getBytes()).header("Authorization", "Bearer " + alice))
                .andExpect(status().isBadRequest());
        mvc.perform(upload(PNG).header("Authorization", "Bearer " + bob)).andExpect(status().isNotFound());
        mvc.perform(upload(PNG)).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/assets/doesnotexist")).andExpect(status().isNotFound());
    }

    @Test
    void sniffRecognisesRealFormatsOnly() {
        assertEquals("image/png", AssetService.sniff(PNG));
        assertEquals("image/jpeg", AssetService.sniff(new byte[] { (byte) 0xFF, (byte) 0xD8, (byte) 0xFF, 0 }));
        assertNull(AssetService.sniff("hello world!".getBytes()));
    }
}
