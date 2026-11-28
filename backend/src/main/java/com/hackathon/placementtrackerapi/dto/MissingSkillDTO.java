package com.hackathon.placementtrackerapi.dto;

import lombok.*;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class MissingSkillDTO {
    private String name;
    private String status;
    private String learningTip;
}