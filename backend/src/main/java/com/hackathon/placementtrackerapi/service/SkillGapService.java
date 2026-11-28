package com.hackathon.placementtrackerapi.service;

import com.hackathon.placementtrackerapi.dto.MissingSkillDTO;
import com.hackathon.placementtrackerapi.dto.SkillGapReportDTO;
import com.hackathon.placementtrackerapi.model.Opportunity;
import com.hackathon.placementtrackerapi.model.User;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.regex.Pattern;

@Service
public class SkillGapService {
    private static final Pattern SKILL_EDGE_SPACES = Pattern.compile(
            "^[\\s\\p{Zs}\\u2028\\u2029\\uFEFF]+|[\\s\\p{Zs}\\u2028\\u2029\\uFEFF]+$");

    private static final Map<String, String> LEARNING_TIPS = Map.of(
            "react", "Build a small dashboard with components, props, and state.",
            "typescript", "Add interfaces and strict types to an existing JS mini-app.",
            "spring boot", "Create a CRUD REST API with Spring Web and Spring Data JPA.",
            "sql", "Practice joins, aggregations, and indexing on sample tables.",
            "mysql", "Design normalized tables and write join queries.",
            "docker", "Write a Dockerfile and run your app in a container."
    );

    public SkillGapReportDTO analyze(User student, Opportunity opportunity) {
        Set<String> studentSkills = new HashSet<>();
        for (String skill : parseSkills(student.getSkillsCsv())) {
            studentSkills.add(skill.toLowerCase(Locale.ROOT));
        }
        List<String> required = parseSkills(opportunity.getRequiredSkillsCsv());

        List<String> matchedSkills = new ArrayList<>();
        List<MissingSkillDTO> missingSkills = new ArrayList<>();

        for (String reqSkill : required) {
            String normalized = reqSkill.toLowerCase(Locale.ROOT);
            if (studentSkills.contains(normalized)) {
                matchedSkills.add(reqSkill);
            } else {
                String tip = LEARNING_TIPS.getOrDefault(
                        normalized,
                        "Complete a short hands-on mini-project using " + reqSkill + "."
                );
                missingSkills.add(MissingSkillDTO.builder()
                        .name(reqSkill)
                        .status("TO_LEARN")
                        .learningTip(tip)
                        .build());
            }
        }

        int totalRequired = required.size();
        int matchedCount = matchedSkills.size();
        Integer matchPercentage = totalRequired == 0
                ? null
                : (int) Math.round((matchedCount * 100.0) / totalRequired);

        return SkillGapReportDTO.builder()
                .opportunityId(opportunity.getId())
                .opportunityTitle(opportunity.getTitle())
                .companyName(opportunity.getCompanyName())
                .opportunityType(opportunity.getOpportunityType())
                .compensationText(opportunity.getCompensationText())
                .matchPercentage(matchPercentage)
                .matchedCount(matchedCount)
                .totalRequiredCount(totalRequired)
                .matchedSkills(matchedSkills)
                .missingSkills(missingSkills)
                .build();
    }

    public static List<String> parseSkills(String csv) {
        return csv == null ? List.of() : normalizeSkills(Arrays.asList(csv.split("[,\\r\\n]")));
    }

    public static List<String> normalizeSkills(List<String> skills) {
        Map<String, String> unique = new LinkedHashMap<>();
        for (String skill : skills) {
            String name = SKILL_EDGE_SPACES.matcher(skill).replaceAll("");
            if (!name.isEmpty()) unique.putIfAbsent(name.toLowerCase(Locale.ROOT), name);
        }
        return List.copyOf(unique.values());
    }
}
