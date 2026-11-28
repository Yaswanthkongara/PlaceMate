package com.hackathon.placementtrackerapi.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Table(name = "users")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, unique = true)
    private String email;

    @JsonIgnore
    @Column(nullable = false)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    @Column(columnDefinition = "TEXT")
    private String skillsCsv;

    @Column(length = 100)
    private String program;

    @Column(name = "study_year", length = 50)
    private String year;

    @Column(name = "academic_score", precision = 5, scale = 2)
    private BigDecimal academicScore;

    @Column(name = "academic_score_type", length = 16)
    private String academicScoreType;
}
