package com.hackathon.placementtrackerapi.repository;

import com.hackathon.placementtrackerapi.model.ApplicationResume;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ApplicationResumeRepository extends JpaRepository<ApplicationResume, Long> {

    interface ResumeName {
        Long getApplicationId();
        String getName();
    }

    @Query("select r.applicationId as applicationId, r.name as name from ApplicationResume r where r.applicationId in :ids")
    List<ResumeName> findNames(@Param("ids") List<Long> ids);

    @Query("select r from ApplicationResume r where r.applicationId = :id and r.application.studentId = :studentId")
    Optional<ApplicationResume> findOwnedResume(@Param("id") Long id, @Param("studentId") Long studentId);
}
