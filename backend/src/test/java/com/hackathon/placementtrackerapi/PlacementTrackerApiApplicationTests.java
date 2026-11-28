package com.hackathon.placementtrackerapi;

import com.hackathon.placementtrackerapi.model.Application;
import com.hackathon.placementtrackerapi.model.ApplicationStatus;
import com.hackathon.placementtrackerapi.model.Role;
import com.hackathon.placementtrackerapi.model.User;
import com.hackathon.placementtrackerapi.repository.ApplicationRepository;
import com.hackathon.placementtrackerapi.repository.UserRepository;
import com.hackathon.placementtrackerapi.service.ResumeUpload;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class PlacementTrackerApiApplicationTests {
    private static final byte[] PDF = "%PDF-1.7\nFixture for signature validation.\n%%EOF".getBytes(StandardCharsets.US_ASCII);

    @Autowired
    private MockMvc mvc;

    @Autowired
    private UserRepository users;

    @Autowired
    private ApplicationRepository applications;

    @Test
    void readsAndUpdatesTheStudentWithoutExposingAPasswordHash() throws Exception {
        String profile = mvc.perform(get("/api/me"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Aarav Sharma"))
                .andExpect(jsonPath("$.program").isString())
                .andExpect(jsonPath("$.year").isString())
                .andExpect(jsonPath("$.skills").isArray())
                .andReturn().getResponse().getContentAsString();
        Number studentId = JsonPath.read(profile, "$.id");
        assertFalse(profile.contains("\"passwordHash\""));

        String legacyProfile = mvc.perform(get("/api/students/{id}", studentId))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertFalse(legacyProfile.contains("\"passwordHash\""));

        mvc.perform(patch("/api/me").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"skills": [" React ", "react", "TypeScript"]}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.skills.length()").value(2))
                .andExpect(jsonPath("$.skills[0]").value("React"))
                .andExpect(jsonPath("$.skills[1]").value("TypeScript"));

        mvc.perform(patch("/api/me").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"academicScore": 8.75, "academicScoreType": "CGPA"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.academicScore").value(8.75))
                .andExpect(jsonPath("$.academicScoreType").value("CGPA"));
        mvc.perform(patch("/api/me").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"academicScore": 11, "academicScoreType": "CGPA"}
                                """))
                .andExpect(status().isBadRequest());
        mvc.perform(patch("/api/me").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"academicScore": 91.25, "academicScoreType": "PERCENTAGE"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.academicScore").value(91.25))
                .andExpect(jsonPath("$.academicScoreType").value("PERCENTAGE"));

        mvc.perform(patch("/api/me").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name": "   "}
                                """))
                .andExpect(status().isBadRequest());

        mvc.perform(get("/api/me"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Aarav Sharma"))
                .andExpect(jsonPath("$.skills.length()").value(2))
                .andExpect(jsonPath("$.skills[0]").value("React"));
    }

    @Test
    void listsOpportunitiesAndPreventsDuplicateApplications() throws Exception {
        String opportunities = mvc.perform(get("/api/opportunities").param("type", "INTERNSHIP"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].companyName").isString())
                .andExpect(jsonPath("$[0].requiredSkillsCsv").isString())
                .andExpect(jsonPath("$[0].opportunityType").value("INTERNSHIP"))
                .andReturn().getResponse().getContentAsString();
        Number opportunityId = JsonPath.read(opportunities, "$[0].id");
        String applied = mvc.perform(multipart("/api/applications")
                        .file(new MockMultipartFile("resume", "C:\\fakepath\\Résumé (v1).pdf", "application/pdf", PDF))
                        .param("opportunityId", opportunityId.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.opportunityId").value(opportunityId.intValue()))
                .andExpect(jsonPath("$.status").value("APPLIED"))
                .andExpect(jsonPath("$.appliedAt").isString())
                .andExpect(jsonPath("$.resumeName").value("Résumé (v1).pdf"))
                .andExpect(jsonPath("$.content").doesNotExist())
                .andReturn().getResponse().getContentAsString();
        Number applicationId = JsonPath.read(applied, "$.id");
        Number studentId = JsonPath.read(applied, "$.studentId");

        mvc.perform(get("/api/applications"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].opportunityId").value(opportunityId.intValue()))
                .andExpect(jsonPath("$[0].resumeName").value("Résumé (v1).pdf"))
                .andExpect(jsonPath("$[0].content").doesNotExist());

        mvc.perform(get("/api/applications/student/{id}", studentId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].resumeName").value("Résumé (v1).pdf"));

        String downloadHeader = mvc.perform(get("/api/applications/{id}/resume", applicationId))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_OCTET_STREAM))
                .andExpect(content().bytes(PDF))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andReturn().getResponse().getHeader(HttpHeaders.CONTENT_DISPOSITION);
        ContentDisposition download = ContentDisposition.parse(downloadHeader);
        assertEquals("attachment", download.getType());
        assertEquals("Résumé (v1).pdf", download.getFilename());

        mvc.perform(multipart("/api/applications").file(pdf()).param("opportunityId", opportunityId.toString()))
                .andExpect(status().isConflict());
    }

    @Test
    void validatesListingsAndKeepsEmptyAndDuplicateRequirementsConsistent() throws Exception {
        mvc.perform(post("/api/opportunities").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":" ","companyName":"Example Co","opportunityType":"INTERNSHIP"}
                                """))
                .andExpect(status().isBadRequest());

        Number duplicate = createOpportunity("HTML, html, Kotlin");
        mvc.perform(get("/api/opportunities/{id}/skill-gap", duplicate))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalRequiredCount").value(2))
                .andExpect(jsonPath("$.matchPercentage").value(50));

        Number empty = createOpportunity("");
        mvc.perform(get("/api/opportunities/{id}/skill-gap", empty))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalRequiredCount").value(0))
                .andExpect(jsonPath("$.matchPercentage").doesNotExist());
        mvc.perform(multipart("/api/applications").file(pdf()).param("opportunityId", empty.toString()))
                .andExpect(status().isPreconditionFailed());
    }

    @Test
    void requiresAtLeastSixtyPercentToApplyAndAllowsExactlySixty() throws Exception {
        Number opportunityId = createOpportunity("HTML, CSS, JavaScript, React, SQL");
        mvc.perform(patch("/api/me").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"skills": ["HTML", "CSS"]}
                                """))
                .andExpect(status().isOk());

        mvc.perform(multipart("/api/applications").file(pdf()).param("opportunityId", opportunityId.toString()))
                .andExpect(status().isPreconditionFailed())
                .andExpect(jsonPath("$.error").value(org.hamcrest.Matchers.containsString("60%")));
        assertEquals(0, applications.count());

        mvc.perform(patch("/api/me").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"skills": ["HTML", "CSS", "JavaScript"]}
                                """))
                .andExpect(status().isOk());
        mvc.perform(multipart("/api/applications").file(pdf()).param("opportunityId", opportunityId.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.matchPercentage").value(60));
    }

    @Test
    void rejectsInvalidUploadsAndKeepsAttachmentsPrivate() throws Exception {
        String initial = mvc.perform(get("/api/me")).andReturn().getResponse().getContentAsString();
        Number workspaceStudentId = JsonPath.read(initial, "$.id");
        Number opportunityId = createOpportunity("HTML");
        User otherStudent = users.save(User.builder()
                .name("Second student").email("attachment-test@example.test").passwordHash("unused-fixture")
                .role(Role.STUDENT).skillsCsv("HTML").build());

        mvc.perform(post("/api/applications").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"opportunityId\":%s}".formatted(opportunityId)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").isString());
        mvc.perform(multipart("/api/applications").param("opportunityId", opportunityId.toString()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").isString());
        mvc.perform(multipart("/api/applications")
                        .file(new MockMultipartFile("resume", "resume.pdf", "application/pdf", "not a PDF".getBytes()))
                        .param("opportunityId", opportunityId.toString()))
                .andExpect(status().isBadRequest());
        mvc.perform(multipart("/api/applications")
                        .file(new MockMultipartFile("resume", "resume.docx", "application/zip", zip("readme.txt")))
                        .param("opportunityId", opportunityId.toString()))
                .andExpect(status().isBadRequest());
        mvc.perform(multipart("/api/applications")
                        .file(new MockMultipartFile("resume", "resume.pdf", "application/pdf", new byte[ResumeUpload.MAX_SIZE + 1]))
                        .param("opportunityId", opportunityId.toString()))
                .andExpect(status().isPayloadTooLarge());

        byte[] docx = zip("[Content_Types].xml", "word/document.xml");
        String submitted = mvc.perform(multipart("/api/applications")
                        .file(new MockMultipartFile("resume", "resume.docx", MediaType.APPLICATION_OCTET_STREAM_VALUE, docx))
                        .param("opportunityId", opportunityId.toString())
                        .param("studentId", otherStudent.getId().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.resumeName").value("resume.docx"))
                .andReturn().getResponse().getContentAsString();
        Number otherApplicationId = JsonPath.read(submitted, "$.id");
        mvc.perform(get("/api/applications/{id}/resume", otherApplicationId))
                .andExpect(status().isNotFound());

        Application legacy = applications.save(Application.builder()
                .studentId(workspaceStudentId.longValue()).opportunityId(opportunityId.longValue())
                .status(ApplicationStatus.APPLIED).appliedAt(Instant.now()).build());
        mvc.perform(get("/api/applications")).andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(legacy.getId().intValue()))
                .andExpect(jsonPath("$[0].resumeName").doesNotExist());
        mvc.perform(get("/api/applications/{id}/resume", legacy.getId()))
                .andExpect(status().isNotFound());
    }

    @Test
    void managesProfileResumeAndSnapshotsItOnApplication() throws Exception {
        mvc.perform(get("/api/me"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.resumeName").doesNotExist());
        mvc.perform(get("/api/me/resume")).andExpect(status().isNotFound());

        mvc.perform(multipart(HttpMethod.PUT, "/api/me/resume").file(pdf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.resumeName").value("resume.pdf"))
                .andExpect(jsonPath("$.content").doesNotExist());
        mvc.perform(get("/api/me"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.resumeName").value("resume.pdf"));
        mvc.perform(patch("/api/me").contentType(MediaType.APPLICATION_JSON).content("{\"skills\":[\"HTML\"]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.resumeName").value("resume.pdf"));
        mvc.perform(get("/api/me/resume"))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_OCTET_STREAM))
                .andExpect(content().bytes(PDF))
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "no-store, private"));

        Number opportunityId = createOpportunity("HTML");
        mvc.perform(multipart("/api/applications").file(pdf())
                        .param("opportunityId", opportunityId.toString())
                        .param("useProfileResume", "true"))
                .andExpect(status().isBadRequest());
        String submitted = mvc.perform(multipart("/api/applications")
                        .param("opportunityId", opportunityId.toString())
                        .param("useProfileResume", "true"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.resumeName").value("resume.pdf"))
                .andReturn().getResponse().getContentAsString();
        Number applicationId = JsonPath.read(submitted, "$.id");

        byte[] replacement = "%PDF-1.7\nReplacement fixture.\n%%EOF".getBytes(StandardCharsets.US_ASCII);
        mvc.perform(multipart(HttpMethod.PUT, "/api/me/resume")
                        .file(new MockMultipartFile("resume", "replacement.pdf", "application/pdf", replacement)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.resumeName").value("replacement.pdf"));
        mvc.perform(get("/api/me/resume"))
                .andExpect(status().isOk())
                .andExpect(content().bytes(replacement));

        mvc.perform(delete("/api/me/resume")).andExpect(status().isNoContent());
        mvc.perform(delete("/api/me/resume")).andExpect(status().isNoContent());
        mvc.perform(get("/api/me")).andExpect(jsonPath("$.resumeName").doesNotExist());
        mvc.perform(get("/api/me/resume")).andExpect(status().isNotFound());
        mvc.perform(get("/api/applications/{id}/resume", applicationId))
                .andExpect(status().isOk())
                .andExpect(content().bytes(PDF));

        mvc.perform(patch("/api/me").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"skills": ["HTML", "CSS"]}
                                """))
                .andExpect(status().isOk());
        Number secondOpportunity = createOpportunity("CSS");
        mvc.perform(multipart("/api/applications")
                        .param("opportunityId", secondOpportunity.toString())
                        .param("useProfileResume", "true"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Save a resume in My Profile or attach a file for this application."));
    }

    @Test
    void omittedLegacySkillsDoesNotClearProfile() throws Exception {
        String initial = mvc.perform(get("/api/me")).andReturn().getResponse().getContentAsString();
        Number studentId = JsonPath.read(initial, "$.id");
        mvc.perform(put("/api/students/{id}/skills", studentId)
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/me"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.skills[0]").value("HTML"));
    }

    private Number createOpportunity(String skills) throws Exception {
        String listing = mvc.perform(post("/api/opportunities").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Example role","companyName":"Example Co","opportunityType":"internship","requiredSkillsCsv":"%s"}
                                """.formatted(skills)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(listing, "$.id");
    }

    private static MockMultipartFile pdf() {
        return new MockMultipartFile("resume", "resume.pdf", "application/pdf", PDF);
    }

    private static byte[] zip(String... names) throws Exception {
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        try (ZipOutputStream archive = new ZipOutputStream(bytes)) {
            for (String name : names) {
                archive.putNextEntry(new ZipEntry(name));
                archive.write("<fixture/>".getBytes(StandardCharsets.UTF_8));
                archive.closeEntry();
            }
        }
        return bytes.toByteArray();
    }
}
