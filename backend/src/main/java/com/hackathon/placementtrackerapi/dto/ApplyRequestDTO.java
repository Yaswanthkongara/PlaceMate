package com.hackathon.placementtrackerapi.dto;

import lombok.*;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor
public class ApplyRequestDTO {
    private Long studentId;
    private Long opportunityId;
}