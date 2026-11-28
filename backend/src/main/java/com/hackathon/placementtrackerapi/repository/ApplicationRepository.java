package com.hackathon.placementtrackerapi.repository;

import com.hackathon.placementtrackerapi.model.Application;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ApplicationRepository extends JpaRepository<Application, Long> {
    List<Application> findByStudentId(Long studentId);
    List<Application> findByStudentIdOrderByAppliedAtDescIdDesc(Long studentId);
    boolean existsByStudentIdAndOpportunityId(Long studentId, Long opportunityId);
}
