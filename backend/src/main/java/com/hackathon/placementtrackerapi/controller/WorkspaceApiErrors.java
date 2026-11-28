package com.hackathon.placementtrackerapi.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.dao.DataAccessException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;
import java.util.Objects;
import java.util.UUID;

@RestControllerAdvice
public class WorkspaceApiErrors {

    private static final Logger LOGGER = LoggerFactory.getLogger(WorkspaceApiErrors.class);

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> requestError(ResponseStatusException error) {
        return ResponseEntity.status(error.getStatusCode())
                .body(Map.of("error", Objects.toString(error.getReason(), "The request could not be completed.")));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, String>> invalidJson() {
        return ResponseEntity.badRequest().body(Map.of("error", "Send a valid JSON object."));
    }

    @ExceptionHandler(DataAccessException.class)
    public ResponseEntity<Map<String, String>> databaseFailure(DataAccessException error) {
        String reference = UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        LOGGER.error("PlaceMate database request failed (reference {}).", reference, error);
        return ResponseEntity.internalServerError().body(Map.of("error",
                "PlaceMate could not save this change. Try again. If it continues, share reference " + reference + "."));
    }
}
