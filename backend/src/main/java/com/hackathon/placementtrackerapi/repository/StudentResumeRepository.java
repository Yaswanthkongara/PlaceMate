package com.hackathon.placementtrackerapi.repository;

import com.hackathon.placementtrackerapi.model.StudentResume;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface StudentResumeRepository extends JpaRepository<StudentResume, Long> {

    @Query("select r.name from StudentResume r where r.studentId = :studentId")
    Optional<String> findNameForStudent(@Param("studentId") Long studentId);
}
