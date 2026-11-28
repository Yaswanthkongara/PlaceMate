package com.hackathon.placementtrackerapi.service;

import com.hackathon.placementtrackerapi.model.Role;
import com.hackathon.placementtrackerapi.model.User;
import com.hackathon.placementtrackerapi.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

@Service
public class WorkspaceStudentService {

    private final UserRepository userRepository;
    private final Long configuredStudentId;
    private final boolean authenticationRequired;

    public WorkspaceStudentService(
            UserRepository userRepository,
            @Value("${placemate.student-id:#{null}}") Long configuredStudentId,
            Environment environment) {
        this.userRepository = userRepository;
        this.configuredStudentId = configuredStudentId;
        this.authenticationRequired = environment.acceptsProfiles(Profiles.of("secured"));
    }

    public boolean isAuthenticationRequired() {
        return authenticationRequired;
    }

    public User findWorkspaceStudent() {
        return findStudent(null);
    }

    public User findStudent(Long studentId) {
        Long selectedId = selectedStudentId(studentId);
        return requireStudent(selectedId == null
                ? userRepository.findFirstByRoleOrderByIdAsc(Role.STUDENT)
                : userRepository.findById(selectedId));
    }

    public User lockStudent(Long studentId) {
        Long selectedId = selectedStudentId(studentId);
        return requireStudent(selectedId == null
                ? userRepository.findTopByRoleOrderByIdAsc(Role.STUDENT)
                : userRepository.findByIdForUpdate(selectedId));
    }

    public User findRecruiterForPosting() {
        return authenticationRequired ? authenticatedAccount(Role.RECRUITER)
                : userRepository.findFirstByRoleOrderByIdAsc(Role.RECRUITER)
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Recruiter not found."));
    }

    private Long selectedStudentId(Long studentId) {
        if (studentId != null && studentId <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Student ID must be positive.");
        }
        if (!authenticationRequired) return studentId == null ? configuredStudentId : studentId;

        Long accountId = authenticatedAccount(Role.STUDENT).getId();
        if (studentId != null && !studentId.equals(accountId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This student record belongs to another account.");
        }
        return accountId;
    }

    private User authenticatedAccount(Role role) {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in to continue.");
        }
        return userRepository.findByEmail(authentication.getName())
                .filter(account -> account.getRole() == role)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "This account cannot access this resource."));
    }

    private User requireStudent(Optional<User> user) {
        return user.filter(candidate -> candidate.getRole() == Role.STUDENT)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Student not found."));
    }
}
