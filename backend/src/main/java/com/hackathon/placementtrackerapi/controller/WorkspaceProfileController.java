package com.hackathon.placementtrackerapi.controller;

import com.hackathon.placementtrackerapi.dto.StudentProfileDTO;
import com.hackathon.placementtrackerapi.model.StudentResume;
import com.hackathon.placementtrackerapi.model.User;
import com.hackathon.placementtrackerapi.repository.StudentResumeRepository;
import com.hackathon.placementtrackerapi.service.ResumeUpload;
import com.hackathon.placementtrackerapi.service.SkillGapService;
import com.hackathon.placementtrackerapi.service.WorkspaceStudentService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Objects;

@RestController
@RequestMapping("/api/me")
@RequiredArgsConstructor
public class WorkspaceProfileController {

    private static final int SKILLS_LENGTH_LIMIT = 1000;
    private final WorkspaceStudentService students;
    private final StudentResumeRepository resumes;

    @GetMapping
    public StudentProfileDTO getProfile() {
        return profileOf(students.findWorkspaceStudent());
    }

    @PatchMapping
    @Transactional
    public StudentProfileDTO updateProfile(@RequestBody Map<String, Object> changes) {
        User student = students.lockStudent(null);
        BigDecimal academicScore = student.getAcademicScore();
        String academicScoreType = student.getAcademicScoreType();
        boolean academicScoreChanged = false;
        for (var change : changes.entrySet()) {
            Object value = change.getValue();
            switch (change.getKey()) {
                case "name" -> student.setName(requiredText(value, "Name", 80));
                case "program" -> student.setProgram(requiredText(value, "Degree or program", 100));
                case "year" -> student.setYear(requiredText(value, "Year of study", 50));
                case "skills" -> student.setSkillsCsv(encodeSkills(value));
                case "academicScore" -> {
                    academicScore = optionalDecimal(value);
                    academicScoreChanged = true;
                }
                case "academicScoreType" -> {
                    academicScoreType = optionalScoreType(value);
                    academicScoreChanged = true;
                }
                default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown profile field.");
            }
        }
        if (academicScoreChanged) {
            if (academicScore == null) {
                academicScoreType = null;
            } else {
                if (academicScoreType == null) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose CGPA or percentage for your academic score.");
                }
                BigDecimal maximum = "CGPA".equals(academicScoreType) ? BigDecimal.TEN : BigDecimal.valueOf(100);
                if (academicScore.signum() < 0 || academicScore.compareTo(maximum) > 0) {
                    String range = "CGPA".equals(academicScoreType) ? "0 to 10" : "0 to 100";
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Your " + academicScoreType + " must be between " + range + ".");
                }
                student.setAcademicScore(academicScore.setScale(2));
                student.setAcademicScoreType(academicScoreType);
            }
            if (academicScore == null) {
                student.setAcademicScore(null);
                student.setAcademicScoreType(null);
            }
        }
        return profileOf(student);
    }

    @PutMapping(value = "/resume", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Transactional
    public StudentProfileDTO saveResume(@RequestParam("resume") MultipartFile file) {
        ResumeUpload upload = ResumeUpload.read(file);
        User student = students.lockStudent(null);
        resumes.findById(student.getId()).ifPresentOrElse(
                saved -> saved.replace(upload.name(), upload.content()),
                () -> resumes.save(new StudentResume(student, upload.name(), upload.content())));
        return profileOf(student, upload.name());
    }

    @GetMapping("/resume")
    public ResponseEntity<byte[]> downloadResume() {
        Long studentId = students.findWorkspaceStudent().getId();
        StudentResume resume = resumes.findById(studentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No resume is saved in your profile."));
        return ResumeDownload.attachment(resume.getName(), resume.getContent());
    }

    @DeleteMapping("/resume")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void deleteResume() {
        resumes.deleteById(students.lockStudent(null).getId());
    }

    private StudentProfileDTO profileOf(User student) {
        return profileOf(student, resumes.findNameForStudent(student.getId()).orElse(null));
    }

    private StudentProfileDTO profileOf(User student, String resumeName) {
        return new StudentProfileDTO(
                student.getId(),
                student.getName(),
                Objects.toString(student.getProgram(), ""),
                Objects.toString(student.getYear(), ""),
                SkillGapService.parseSkills(student.getSkillsCsv()),
                students.isAuthenticationRequired(),
                resumeName,
                student.getAcademicScore(),
                student.getAcademicScoreType());
    }

    private static BigDecimal optionalDecimal(Object value) {
        if (value == null || value instanceof String string && string.isBlank()) return null;
        try {
            BigDecimal score = value instanceof Number number
                    ? new BigDecimal(number.toString())
                    : value instanceof String string ? new BigDecimal(string.strip()) : null;
            if (score == null || score.scale() > 2) throw new NumberFormatException();
            return score;
        } catch (NumberFormatException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter an academic score with up to two decimal places.");
        }
    }

    private static String optionalScoreType(Object value) {
        if (value == null || value instanceof String string && string.isBlank()) return null;
        if (!(value instanceof String string)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose CGPA or percentage for your academic score.");
        }
        String normalized = string.strip().toUpperCase(java.util.Locale.ROOT);
        if (!normalized.equals("CGPA") && !normalized.equals("PERCENTAGE")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose CGPA or percentage for your academic score.");
        }
        return normalized;
    }

    private static String requiredText(Object value, String field, int limit) {
        String text = value instanceof String string ? string.strip() : "";
        if (text.isEmpty() || text.length() > limit) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, field + " must be between 1 and " + limit + " characters.");
        }
        return text;
    }

    private static String encodeSkills(Object value) {
        if (!(value instanceof List<?> skills) || !skills.stream().allMatch(String.class::isInstance)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Skills must be an array of strings.");
        }
        List<String> names = skills.stream().map(String.class::cast).toList();
        if (names.stream().anyMatch(skill -> skill.contains(",") || skill.contains("\n") || skill.contains("\r"))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Send each skill as a separate array entry.");
        }
        List<String> normalized = SkillGapService.normalizeSkills(names);
        if (String.join(",", normalized).length() > SKILLS_LENGTH_LIMIT) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Skills must fit within " + SKILLS_LENGTH_LIMIT + " characters.");
        }
        return String.join(", ", normalized);
    }
}
