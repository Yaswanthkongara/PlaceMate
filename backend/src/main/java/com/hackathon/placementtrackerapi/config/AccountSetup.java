package com.hackathon.placementtrackerapi.config;

import com.hackathon.placementtrackerapi.model.Role;
import com.hackathon.placementtrackerapi.model.User;
import com.hackathon.placementtrackerapi.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.env.Environment;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.util.Locale;

@Component
@Profile("secured & account-setup")
@RequiredArgsConstructor
public class AccountSetup implements CommandLineRunner {
    private final UserRepository users;
    private final Environment environment;

    @Override
    @Transactional
    public void run(String... args) {
        String email = environment.getRequiredProperty("PLACEMATE_ACCOUNT_EMAIL").strip().toLowerCase(Locale.ROOT);
        String password = environment.getRequiredProperty("PLACEMATE_ACCOUNT_PASSWORD");
        if (email.isEmpty() || email.length() > 255 || !email.contains("@")) {
            throw new IllegalArgumentException("Set PLACEMATE_ACCOUNT_EMAIL to a valid email.");
        }
        if (password.isBlank() || password.length() < 12 || password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new IllegalArgumentException("Use a nonblank account password of at least 12 characters and at most 72 UTF-8 bytes.");
        }
        User account = users.findByEmail(email).orElseGet(() -> {
            String name = environment.getRequiredProperty("PLACEMATE_ACCOUNT_NAME").strip();
            if (name.isEmpty() || name.length() > 255) {
                throw new IllegalArgumentException("Set PLACEMATE_ACCOUNT_NAME for a new account.");
            }
            Role role = Role.valueOf(environment.getRequiredProperty("PLACEMATE_ACCOUNT_ROLE").strip().toUpperCase(Locale.ROOT));
            return User.builder().email(email).name(name).role(role).skillsCsv("").build();
        });
        account.setPasswordHash(new BCryptPasswordEncoder().encode(password));
        users.save(account);
    }
}
