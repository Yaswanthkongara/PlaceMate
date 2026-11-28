package com.hackathon.placementtrackerapi.config;

import com.hackathon.placementtrackerapi.model.Opportunity;
import com.hackathon.placementtrackerapi.model.Role;
import com.hackathon.placementtrackerapi.model.User;
import com.hackathon.placementtrackerapi.repository.OpportunityRepository;
import com.hackathon.placementtrackerapi.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Component
@Profile("!secured & !account-setup")
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final OpportunityRepository opportunityRepository;

    @Override
    @Transactional
    public void run(String... args) {
        String studentEmail = "aarav@placemate.demo";
        if (userRepository.findByEmail(studentEmail).isEmpty()) {
            userRepository.save(User.builder()
                    .name("Aarav Sharma")
                    .program("B.Tech Computer Science")
                    .year("Final year")
                    .email(studentEmail)
                    .passwordHash("!local-demo")
                    .role(Role.STUDENT)
                    .skillsCsv("HTML, CSS, JavaScript, Git, Manual Testing")
                    .build());
        }

        String recruiterEmail = "recruiter@placemate.demo";
        User recruiter = userRepository.findByEmail(recruiterEmail).orElseGet(() ->
                userRepository.save(User.builder()
                    .name("Priya Recruiter")
                    .email(recruiterEmail)
                    .passwordHash("!local-demo")
                    .role(Role.RECRUITER)
                    .skillsCsv("")
                    .build()));

        if (recruiter.getRole() != Role.RECRUITER) return;

        if (opportunityRepository.count() == 0) {
            opportunityRepository.saveAll(List.of(
                    Opportunity.builder()
                            .title("Frontend Developer Intern")
                            .companyName("PixelCraft Studio")
                            .opportunityType("INTERNSHIP")
                            .compensationText("₹18,000 / month")
                            .requiredSkillsCsv("HTML, CSS, JavaScript, Git, React, TypeScript")
                            .postedById(recruiter.getId())
                            .build(),
                    Opportunity.builder()
                            .title("UI/UX Design Intern")
                            .companyName("Form & Field Design")
                            .opportunityType("INTERNSHIP")
                            .compensationText("₹15,000 / month")
                            .requiredSkillsCsv("HTML, CSS, Figma, Wireframing, Prototyping")
                            .postedById(recruiter.getId())
                            .build(),
                    Opportunity.builder()
                            .title("QA Automation Engineer")
                            .companyName("Verity Loop")
                            .opportunityType("PLACEMENT")
                            .compensationText("5.5 LPA")
                            .requiredSkillsCsv("JavaScript, Manual Testing, Selenium, Java, SQL")
                            .postedById(recruiter.getId())
                            .build(),
                    Opportunity.builder()
                            .title("Java Backend Developer")
                            .companyName("CloudScale Systems")
                            .opportunityType("PLACEMENT")
                            .compensationText("7.0 LPA")
                            .requiredSkillsCsv("Java, Spring Boot, MySQL, REST APIs, Git")
                            .postedById(recruiter.getId())
                            .build(),
                    Opportunity.builder()
                            .title("Full Stack Web Intern")
                            .companyName("NexaLabs")
                            .opportunityType("INTERNSHIP")
                            .compensationText("₹20,000 / month")
                            .requiredSkillsCsv("HTML, CSS, JavaScript, React, Spring Boot, MySQL")
                            .postedById(recruiter.getId())
                            .build(),
                    Opportunity.builder()
                            .title("Software Engineer Trainee")
                            .companyName("BrightBridge Tech")
                            .opportunityType("PLACEMENT")
                            .compensationText("6.0 LPA")
                            .requiredSkillsCsv("Java, SQL, Git, Data Structures, OOP")
                            .postedById(recruiter.getId())
                            .build()
            ));
        }

        Long recruiterId = recruiter.getId();
        List<Opportunity> additionalRoles = List.of(
                sampleRole(recruiterId, "Data Analyst Intern", "Metric Grove", "INTERNSHIP",
                        "Python, SQL, Excel, pandas, Power BI"),
                sampleRole(recruiterId, "Junior Full-Stack Developer", "CodeHarbor Labs", "PLACEMENT",
                        "JavaScript, Git, React, Node.js, Express, PostgreSQL"),
                sampleRole(recruiterId, "Cloud Support Associate", "Nimbus Grid", "PLACEMENT",
                        "Azure, Docker, HTTP, Git, Python"),
                sampleRole(recruiterId, "Python Backend Developer Intern", "Asterline Labs", "INTERNSHIP",
                        "Python, Django, SQL, REST APIs, Git"),
                sampleRole(recruiterId, "DevOps Engineer Trainee", "Stackbridge Systems", "PLACEMENT",
                        "Linux, Git, Docker, GitHub Actions, Kubernetes"),
                sampleRole(recruiterId, "Product Support Engineer", "Meridian Systems", "PLACEMENT",
                        "Linux, SQL, HTTP, Troubleshooting, Communication", "4.8 LPA"),
                sampleRole(recruiterId, "Data Engineering Intern", "Riverlane Analytics", "INTERNSHIP",
                        "Python, SQL, ETL, pandas, Git", "₹24,000 / month"),
                sampleRole(recruiterId, "Cybersecurity Analyst Intern", "Northstar Security", "INTERNSHIP",
                        "Linux, Networking, Python, SIEM, Security Basics", "₹22,000 / month"),
                sampleRole(recruiterId, "Android App Developer", "Orbit Apps", "PLACEMENT",
                        "Kotlin, Android, REST APIs, Git, UI Testing", "6.2 LPA"),
                sampleRole(recruiterId, "Business Analyst Intern", "Fieldnote Consulting", "INTERNSHIP",
                        "Excel, SQL, Power BI, Communication, Requirements Analysis", "₹20,000 / month")
        );
        for (Opportunity role : additionalRoles) {
            if (!opportunityRepository.existsByTitleIgnoreCaseAndCompanyNameIgnoreCase(role.getTitle(), role.getCompanyName())) {
                opportunityRepository.save(role);
            }
        }
    }

    private static Opportunity sampleRole(Long recruiterId, String title, String companyName, String type, String skills) {
        return sampleRole(recruiterId, title, companyName, type, skills, null);
    }

    private static Opportunity sampleRole(Long recruiterId, String title, String companyName, String type,
                                          String skills, String compensation) {
        return Opportunity.builder()
                .title(title)
                .companyName(companyName)
                .opportunityType(type)
                .compensationText(compensation)
                .requiredSkillsCsv(skills)
                .postedById(recruiterId)
                .build();
    }
}
