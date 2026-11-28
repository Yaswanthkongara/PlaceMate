package com.hackathon.placementtrackerapi.controller;

import com.hackathon.placementtrackerapi.dto.SkillGapReportDTO;
import com.hackathon.placementtrackerapi.model.Opportunity;
import com.hackathon.placementtrackerapi.model.User;
import com.hackathon.placementtrackerapi.repository.OpportunityRepository;
import com.hackathon.placementtrackerapi.service.SkillGapService;
import com.hackathon.placementtrackerapi.service.WorkspaceStudentService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Comparator;
import java.util.List;
import java.util.Locale;

@RestController
@RequestMapping("/api/opportunities")
@RequiredArgsConstructor
public class OpportunityController {

    private final OpportunityRepository opportunityRepository;
    private final WorkspaceStudentService students;
    private final SkillGapService skillGapService;

    @GetMapping
    public List<Opportunity> getAllOpportunities(@RequestParam(required = false) String type) {
        if (type != null && !type.isBlank()) {
            return opportunityRepository.findByOpportunityTypeIgnoreCase(type);
        }
        return opportunityRepository.findAll();
    }

    @PostMapping
    public Opportunity createOpportunity(@RequestBody OpportunityInput input) {
        String title = requiredText(input.title(), "Title");
        String company = requiredText(input.companyName(), "Company name");
        String type = requiredText(input.opportunityType(), "Opportunity type").toUpperCase(Locale.ROOT);
        if (!type.equals("INTERNSHIP") && !type.equals("PLACEMENT")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Opportunity type must be INTERNSHIP or PLACEMENT.");
        }
        String compensation = input.compensationText() == null ? null : input.compensationText().strip();
        if (compensation != null && compensation.length() > 255) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Compensation must fit within 255 characters.");
        }
        String skills = String.join(", ", SkillGapService.parseSkills(input.requiredSkillsCsv()));
        return opportunityRepository.save(Opportunity.builder()
                .title(title)
                .companyName(company)
                .opportunityType(type)
                .compensationText(compensation)
                .requiredSkillsCsv(skills)
                .postedById(students.findRecruiterForPosting().getId())
                .build());
    }

    @GetMapping("/recommended")
    public List<SkillGapReportDTO> getRecommended(@RequestParam(required = false) Long studentId) {
        User student = students.findStudent(studentId);

        return opportunityRepository.findAll().stream()
                .map(opp -> skillGapService.analyze(student, opp))
                .sorted(Comparator.comparing(SkillGapReportDTO::getMatchPercentage,
                        Comparator.nullsLast(Comparator.reverseOrder())))
                .toList();
    }

    @GetMapping("/{id}/skill-gap")
    public SkillGapReportDTO getSkillGap(
            @PathVariable Long id,
            @RequestParam(required = false) Long studentId) {
        User student = students.findStudent(studentId);
        Opportunity opportunity = opportunityRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Opportunity not found."));

        return skillGapService.analyze(student, opportunity);
    }

    private static String requiredText(String value, String field) {
        if (value == null || value.isBlank() || value.strip().length() > 255) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, field + " must be between 1 and 255 characters.");
        }
        return value.strip();
    }

    public record OpportunityInput(String title, String companyName, String opportunityType,
                                   String compensationText, String requiredSkillsCsv) {}
}
