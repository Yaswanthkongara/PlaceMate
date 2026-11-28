package com.hackathon.placementtrackerapi.controller;

import com.hackathon.placementtrackerapi.dto.OverviewDTO;
import com.hackathon.placementtrackerapi.model.User;
import com.hackathon.placementtrackerapi.repository.ApplicationRepository;
import com.hackathon.placementtrackerapi.repository.OpportunityRepository;
import com.hackathon.placementtrackerapi.service.SkillGapService;
import com.hackathon.placementtrackerapi.service.WorkspaceStudentService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import java.util.Comparator;
import java.util.Objects;

@RestController
@RequestMapping("/api/overview")
@RequiredArgsConstructor
public class OverviewController {

    private final WorkspaceStudentService students;
    private final OpportunityRepository opportunityRepository;
    private final ApplicationRepository applicationRepository;
    private final SkillGapService skillGapService;

    @GetMapping("/{studentId}")
    public OverviewDTO getOverview(@PathVariable Long studentId) {
        User student = students.findStudent(studentId);

        var opportunities = opportunityRepository.findAll();
        Integer topMatch = opportunities.stream()
                .map(opp -> skillGapService.analyze(student, opp).getMatchPercentage())
                .filter(Objects::nonNull)
                .max(Comparator.naturalOrder())
                .orElse(null);

        return OverviewDTO.builder()
                .studentName(student.getName())
                .totalOpportunities(opportunities.size())
                .targetRoleMatchPercentage(topMatch)
                .applicationsCount(applicationRepository.findByStudentId(studentId).size())
                .build();
    }
}
