package com.hackathon.placementtrackerapi.controller;

import com.hackathon.placementtrackerapi.model.Role;
import com.hackathon.placementtrackerapi.model.User;
import com.hackathon.placementtrackerapi.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Profile;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.util.Locale;

@RestController
@RequestMapping("/api/register")
@RequiredArgsConstructor
@Profile("secured & !account-setup")
public class StudentRegistrationController {

    private static final int NAME_LIMIT = 80;
    private static final int EMAIL_LIMIT = 255;
    private static final int PASSWORD_MIN_BYTES = 12;
    private static final int PASSWORD_MAX_BYTES = 72;
    private static final String EMAIL_PATTERN = "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$";

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;

    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public void register(@RequestBody StudentRegistration request) {
        String name = request.name() == null ? "" : request.name().strip();
        String email = request.email() == null ? "" : request.email().strip().toLowerCase(Locale.ROOT);
        String password = request.password() == null ? "" : request.password();

        if (name.isEmpty() || name.length() > NAME_LIMIT) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a name of 1 to 80 characters.");
        }
        if (email.length() > EMAIL_LIMIT || !email.matches(EMAIL_PATTERN)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a valid email address.");
        }
        int passwordBytes = password.getBytes(StandardCharsets.UTF_8).length;
        if (passwordBytes < PASSWORD_MIN_BYTES || passwordBytes > PASSWORD_MAX_BYTES) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Use a password of at least 12 and at most 72 UTF-8 bytes.");
        }
        if (users.findByEmail(email).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this email already exists.");
        }

        User student = User.builder()
                .name(name)
                .email(email)
                .passwordHash(passwordEncoder.encode(password))
                .role(Role.STUDENT)
                .skillsCsv("")
                .build();
        try {
            users.saveAndFlush(student);
        } catch (DataIntegrityViolationException duplicateEmail) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "An account with this email already exists.", duplicateEmail);
        }
    }

    public record StudentRegistration(String name, String email, String password) {}
}
