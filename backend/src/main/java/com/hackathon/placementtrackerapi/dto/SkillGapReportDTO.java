package com.hackathon.placementtrackerapi.dto;

import lombok.*;
import java.util.List;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class SkillGapReportDTO {
    private Long opportunityId;
    private String opportunityTitle;
    private String companyName;
    private String opportunityType;
    private String compensationText;
    private Integer matchPercentage;
    private int matchedCount;
    private int totalRequiredCount;
    private List<String> matchedSkills;
    private List<MissingSkillDTO> missingSkills;
}
