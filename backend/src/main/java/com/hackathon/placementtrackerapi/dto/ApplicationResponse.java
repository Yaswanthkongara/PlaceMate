package com.hackathon.placementtrackerapi.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.hackathon.placementtrackerapi.model.Application;
import com.hackathon.placementtrackerapi.model.ApplicationStatus;

import java.time.Instant;

public record ApplicationResponse(
        Long id,
        Long studentId,
        Long opportunityId,
        Integer matchPercentage,
        String missingSkillsCsv,
        ApplicationStatus status,
        Instant appliedAt,
        @JsonInclude(JsonInclude.Include.NON_NULL) String resumeName) {

    public static ApplicationResponse from(Application application, String resumeName) {
        return new ApplicationResponse(
                application.getId(), application.getStudentId(), application.getOpportunityId(),
                application.getMatchPercentage(), application.getMissingSkillsCsv(),
                application.getStatus(), application.getAppliedAt(), resumeName);
    }
}
