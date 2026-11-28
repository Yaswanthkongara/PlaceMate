package com.hackathon.placementtrackerapi.controller;

import com.hackathon.placementtrackerapi.dto.ApplicationResponse;
import com.hackathon.placementtrackerapi.dto.MissingSkillDTO;
import com.hackathon.placementtrackerapi.dto.SkillGapReportDTO;
import com.hackathon.placementtrackerapi.model.Application;
import com.hackathon.placementtrackerapi.model.ApplicationResume;
import com.hackathon.placementtrackerapi.model.ApplicationStatus;
import com.hackathon.placementtrackerapi.model.Opportunity;
import com.hackathon.placementtrackerapi.model.StudentResume;
import com.hackathon.placementtrackerapi.model.User;
import com.hackathon.placementtrackerapi.repository.ApplicationRepository;
import com.hackathon.placementtrackerapi.repository.ApplicationResumeRepository;
import com.hackathon.placementtrackerapi.repository.OpportunityRepository;
import com.hackathon.placementtrackerapi.repository.StudentResumeRepository;
import com.hackathon.placementtrackerapi.service.ResumeUpload;
import com.hackathon.placementtrackerapi.service.SkillGapService;
import com.hackathon.placementtrackerapi.service.WorkspaceStudentService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/applications")
@RequiredArgsConstructor
public class ApplicationController {
    private static final int MINIMUM_MATCH_PERCENTAGE = 60;

    private final ApplicationRepository applicationRepository;
    private final ApplicationResumeRepository resumeRepository;
    private final StudentResumeRepository studentResumes;
    private final WorkspaceStudentService students;
    private final OpportunityRepository opportunityRepository;
    private final SkillGapService skillGapService;

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Transactional
    public ApplicationResponse apply(
            @RequestParam("opportunityId") Long opportunityId,
            @RequestParam(name = "studentId", required = false) Long studentId,
            @RequestParam(name = "resume", required = false) MultipartFile upload,
            @RequestParam(name = "useProfileResume", required = false) String useProfileResume) {
        if (opportunityId <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Opportunity ID must be positive.");
        }
        boolean useSaved = "true".equals(useProfileResume);
        if (useProfileResume != null && !useSaved && !"false".equals(useProfileResume)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "useProfileResume must be true or false.");
        }
        if (useSaved == (upload != null)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose either your saved resume or a file for this application.");
        }
        ResumeUpload uploaded = useSaved ? null : ResumeUpload.read(upload);

        // Lock the student before checking for an existing application so concurrent submits serialize.
        User student = students.lockStudent(studentId);
        Opportunity opportunity = opportunityRepository.findById(opportunityId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Opportunity not found."));
        if (applicationRepository.existsByStudentIdAndOpportunityId(student.getId(), opportunityId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "You have already applied for this opportunity.");
        }
        ResumeUpload resume = useSaved ? savedResume(student.getId()) : uploaded;

        SkillGapReportDTO report = skillGapService.analyze(student, opportunity);
        if (report.getMatchPercentage() == null || report.getMatchPercentage() < MINIMUM_MATCH_PERCENTAGE) {
            throw new ResponseStatusException(HttpStatus.PRECONDITION_FAILED,
                    "You need a 60% role match or higher to apply. Add relevant skills to your profile and try again.");
        }
        String missingCsv = report.getMissingSkills().stream()
                .map(MissingSkillDTO::getName)
                .collect(Collectors.joining(", "));

        Application application = Application.builder()
                .studentId(student.getId())
                .opportunityId(opportunity.getId())
                .matchPercentage(Application.storedMatchPercentage(report.getMatchPercentage()))
                .missingSkillsCsv(missingCsv)
                .status(ApplicationStatus.APPLIED)
                .appliedAt(Instant.now().truncatedTo(ChronoUnit.MICROS))
                .build();

        Application saved = applicationRepository.save(application);
        resumeRepository.save(new ApplicationResume(saved, resume.name(), resume.content()));
        return ApplicationResponse.from(saved, resume.name());
    }

    @PostMapping
    public void requireResume() {
        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Choose your saved resume or attach a PDF or DOCX and submit as multipart form data.");
    }

    @GetMapping
    public List<ApplicationResponse> getWorkspaceApplications() {
        return listApplications(students.findWorkspaceStudent().getId());
    }

    @GetMapping("/student/{studentId}")
    public List<ApplicationResponse> getStudentApplications(@PathVariable Long studentId) {
        return listApplications(students.findStudent(studentId).getId());
    }

    @GetMapping("/{id}/resume")
    public ResponseEntity<byte[]> downloadResume(@PathVariable Long id) {
        Long studentId = students.findWorkspaceStudent().getId();
        ApplicationResume resume = resumeRepository.findOwnedResume(id, studentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Resume not found."));
        return ResumeDownload.attachment(resume.getName(), resume.getContent());
    }

    private ResumeUpload savedResume(Long studentId) {
        StudentResume resume = studentResumes.findById(studentId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Save a resume in My Profile or attach a file for this application."));
        return new ResumeUpload(resume.getName(), resume.getContent());
    }

    private List<ApplicationResponse> listApplications(Long studentId) {
        List<Application> applications = applicationRepository.findByStudentIdOrderByAppliedAtDescIdDesc(studentId);
        if (applications.isEmpty()) return List.of();

        List<Long> ids = applications.stream().map(Application::getId).toList();
        Map<Long, String> resumeNames = resumeRepository.findNames(ids).stream().collect(Collectors.toMap(
                ApplicationResumeRepository.ResumeName::getApplicationId,
                ApplicationResumeRepository.ResumeName::getName));
        return applications.stream()
                .map(application -> ApplicationResponse.from(application, resumeNames.get(application.getId())))
                .toList();
    }
}
