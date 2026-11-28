package com.hackathon.placementtrackerapi.repository;

import com.hackathon.placementtrackerapi.model.Opportunity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface OpportunityRepository extends JpaRepository<Opportunity, Long> {
    List<Opportunity> findByOpportunityTypeIgnoreCase(String opportunityType);

    boolean existsByTitleIgnoreCaseAndCompanyNameIgnoreCase(String title, String companyName);
}
