package com.hackathon.placementtrackerapi;

import com.hackathon.placementtrackerapi.model.Role;
import com.hackathon.placementtrackerapi.model.User;
import com.hackathon.placementtrackerapi.repository.UserRepository;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:placemate-secured-tests;MODE=MySQL")
@AutoConfigureMockMvc
@ActiveProfiles({"secured", "test"})
class WorkspaceSecurityTests {
    private static final String PASSWORD = "test-only-password";
    private static final String LISTING = """
            {"title":"Intern","companyName":"Example Co","opportunityType":"INTERNSHIP"}
            """;
    @Autowired private MockMvc mvc;
    @Autowired private UserRepository users;
    @Autowired private BCryptPasswordEncoder encoder;

    @Test
    void signsInAndEnforcesAccountOwnershipAndRecruiterRole() throws Exception {
        User student = account("student@example.test", Role.STUDENT);
        User other = account("other@example.test", Role.STUDENT);
        User recruiter = account("recruiter@example.test", Role.RECRUITER);

        mvc.perform(get("/api/me")).andExpect(status().isUnauthorized());
        MockHttpSession session = signIn(student.getEmail());
        mvc.perform(get("/api/me").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(student.getId().intValue()))
                .andExpect(jsonPath("$.authenticated").value(true));
        mvc.perform(get("/api/students/{id}", other.getId()).session(session))
                .andExpect(status().isForbidden());
        mvc.perform(patch("/api/me").session(session).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isForbidden());
        Csrf studentToken = csrf(session);
        mvc.perform(patch("/api/me").session(session).header(studentToken.header(), studentToken.token())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"skills\":[\"Java\"]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.skills[0]").value("Java"));
        mvc.perform(post("/api/opportunities").session(session).header(studentToken.header(), studentToken.token())
                        .contentType(MediaType.APPLICATION_JSON).content(LISTING))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/logout").session(session).header(studentToken.header(), studentToken.token()))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/me")).andExpect(status().isUnauthorized());

        MockHttpSession recruiterSession = signIn(recruiter.getEmail());
        Csrf recruiterToken = csrf(recruiterSession);
        mvc.perform(post("/api/opportunities").session(recruiterSession)
                        .header(recruiterToken.header(), recruiterToken.token())
                        .contentType(MediaType.APPLICATION_JSON).content(LISTING))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.postedById").value(recruiter.getId().intValue()));
    }

    @Test
    void registersStudentAccountsWithHashedPasswordsAndRejectsDuplicates() throws Exception {
        MockHttpSession session = new MockHttpSession();
        Csrf token = csrf(session);
        String registration = """
                {"name":"New Student","email":" NEW.STUDENT@example.test ","password":"%s"}
                """.formatted(PASSWORD);

        mvc.perform(post("/api/register").session(token.session()).header(token.header(), token.token())
                        .contentType(MediaType.APPLICATION_JSON).content(registration))
                .andExpect(status().isCreated());

        User created = users.findByEmail("new.student@example.test").orElseThrow();
        assertEquals(Role.STUDENT, created.getRole());
        assertTrue(encoder.matches(PASSWORD, created.getPasswordHash()));
        assertFalse(PASSWORD.equals(created.getPasswordHash()));

        mvc.perform(post("/api/register").session(token.session()).header(token.header(), token.token())
                        .contentType(MediaType.APPLICATION_JSON).content(registration))
                .andExpect(status().isConflict());

        MockHttpSession signedIn = signIn(created.getEmail());
        mvc.perform(get("/api/me").session(signedIn))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("New Student"))
                .andExpect(jsonPath("$.authenticated").value(true));
    }

    private User account(String email, Role role) {
        return users.save(User.builder().email(email).name(email).role(role)
                .passwordHash(encoder.encode(PASSWORD)).build());
    }

    private MockHttpSession signIn(String email) throws Exception {
        Csrf csrf = csrf(new MockHttpSession());
        return (MockHttpSession) mvc.perform(post("/api/login").session(csrf.session())
                        .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                        .header(csrf.header(), csrf.token())
                        .param("username", email).param("password", PASSWORD))
                .andExpect(status().isNoContent()).andReturn().getRequest().getSession();
    }

    private Csrf csrf(MockHttpSession session) throws Exception {
        String payload = mvc.perform(get("/api/csrf").session(session))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return new Csrf(session, JsonPath.read(payload, "$.headerName"), JsonPath.read(payload, "$.token"));
    }

    private record Csrf(MockHttpSession session, String header, String token) {}
}
