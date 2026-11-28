package com.hackathon.placementtrackerapi.dto;

import lombok.*;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class OverviewDTO {
    private String studentName;
    private long totalOpportunities;
    private Integer targetRoleMatchPercentage;
    private long applicationsCount;
}
