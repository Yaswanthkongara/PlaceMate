package com.hackathon.placementtrackerapi.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.Instant;

@Entity
@Table(name = "applications")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Application {
    private static final int UNAVAILABLE_MATCH = -1;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long studentId;

    @Column(nullable = false)
    private Long opportunityId;

    private int matchPercentage;

    @Column(columnDefinition = "TEXT")
    private String missingSkillsCsv;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ApplicationStatus status;

    @Column(nullable = false)
    private Instant appliedAt;

    // The existing integer column retains previous application snapshots.
    public static int storedMatchPercentage(Integer score) {
        return score == null ? UNAVAILABLE_MATCH : score;
    }

    public Integer getMatchPercentage() {
        return matchPercentage == UNAVAILABLE_MATCH ? null : matchPercentage;
    }
}
