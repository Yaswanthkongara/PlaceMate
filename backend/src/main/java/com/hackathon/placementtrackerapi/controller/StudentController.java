package com.hackathon.placementtrackerapi.controller;

import com.hackathon.placementtrackerapi.model.User;
import com.hackathon.placementtrackerapi.service.SkillGapService;
import com.hackathon.placementtrackerapi.service.WorkspaceStudentService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@RestController
@RequestMapping("/api/students")
@RequiredArgsConstructor
public class StudentController {

    private final WorkspaceStudentService students;

    @GetMapping("/{id}")
    public User getStudent(@PathVariable Long id) {
        return students.findStudent(id);
    }

    @PutMapping("/{id}/skills")
    @Transactional
    public User updateSkills(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        if (!(body.get("skillsCsv") instanceof String csv)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Provide skillsCsv as a string.");
        }
        String skills = String.join(", ", SkillGapService.parseSkills(csv));
        User student = students.lockStudent(id);
        student.setSkillsCsv(skills);
        return student;
    }
}
