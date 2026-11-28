package com.hackathon.placementtrackerapi.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.math.BigDecimal;
import java.util.List;

public record StudentProfileDTO(
        Long id,
        String name,
        String program,
        String year,
        List<String> skills,
        boolean authenticated,
        @JsonInclude(JsonInclude.Include.NON_NULL) String resumeName,
        BigDecimal academicScore,
        String academicScoreType) {}
