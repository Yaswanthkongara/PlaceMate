package com.hackathon.placementtrackerapi.model;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "opportunities")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Opportunity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String title;

    @Column(nullable = false)
    private String companyName;

    @Column(nullable = false)
    private String opportunityType;

    private String compensationText;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String requiredSkillsCsv;

    private Long postedById;
}