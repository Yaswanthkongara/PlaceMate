ALTER TABLE student_resumes
    MODIFY COLUMN content LONGBLOB NOT NULL;

ALTER TABLE application_resumes
    MODIFY COLUMN content LONGBLOB NOT NULL;

SET @placemate_score_ddl = IF(
    (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'academic_score') = 0,
    'ALTER TABLE users ADD COLUMN academic_score DECIMAL(5,2) NULL',
    'SELECT 1'
);
PREPARE placemate_score_stmt FROM @placemate_score_ddl;
EXECUTE placemate_score_stmt;
DEALLOCATE PREPARE placemate_score_stmt;

SET @placemate_score_type_ddl = IF(
    (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'academic_score_type') = 0,
    'ALTER TABLE users ADD COLUMN academic_score_type VARCHAR(16) NULL',
    'SELECT 1'
);
PREPARE placemate_score_type_stmt FROM @placemate_score_type_ddl;
EXECUTE placemate_score_type_stmt;
DEALLOCATE PREPARE placemate_score_type_stmt;

INSERT INTO opportunities (title, company_name, opportunity_type, compensation_text, required_skills_csv, posted_by_id)
SELECT 'Product Support Engineer', 'Meridian Systems', 'PLACEMENT', '4.8 LPA',
       'Linux, SQL, HTTP, Troubleshooting, Communication',
       (SELECT id FROM users WHERE role = 'RECRUITER' ORDER BY id LIMIT 1)
WHERE NOT EXISTS (
    SELECT 1 FROM opportunities WHERE title = 'Product Support Engineer' AND company_name = 'Meridian Systems'
);

INSERT INTO opportunities (title, company_name, opportunity_type, compensation_text, required_skills_csv, posted_by_id)
SELECT 'Data Engineering Intern', 'Riverlane Analytics', 'INTERNSHIP', '₹24,000 / month',
       'Python, SQL, ETL, pandas, Git',
       (SELECT id FROM users WHERE role = 'RECRUITER' ORDER BY id LIMIT 1)
WHERE NOT EXISTS (
    SELECT 1 FROM opportunities WHERE title = 'Data Engineering Intern' AND company_name = 'Riverlane Analytics'
);

INSERT INTO opportunities (title, company_name, opportunity_type, compensation_text, required_skills_csv, posted_by_id)
SELECT 'Cybersecurity Analyst Intern', 'Northstar Security', 'INTERNSHIP', '₹22,000 / month',
       'Linux, Networking, Python, SIEM, Security Basics',
       (SELECT id FROM users WHERE role = 'RECRUITER' ORDER BY id LIMIT 1)
WHERE NOT EXISTS (
    SELECT 1 FROM opportunities WHERE title = 'Cybersecurity Analyst Intern' AND company_name = 'Northstar Security'
);

INSERT INTO opportunities (title, company_name, opportunity_type, compensation_text, required_skills_csv, posted_by_id)
SELECT 'Android App Developer', 'Orbit Apps', 'PLACEMENT', '6.2 LPA',
       'Kotlin, Android, REST APIs, Git, UI Testing',
       (SELECT id FROM users WHERE role = 'RECRUITER' ORDER BY id LIMIT 1)
WHERE NOT EXISTS (
    SELECT 1 FROM opportunities WHERE title = 'Android App Developer' AND company_name = 'Orbit Apps'
);

INSERT INTO opportunities (title, company_name, opportunity_type, compensation_text, required_skills_csv, posted_by_id)
SELECT 'Business Analyst Intern', 'Fieldnote Consulting', 'INTERNSHIP', '₹20,000 / month',
       'Excel, SQL, Power BI, Communication, Requirements Analysis',
       (SELECT id FROM users WHERE role = 'RECRUITER' ORDER BY id LIMIT 1)
WHERE NOT EXISTS (
    SELECT 1 FROM opportunities WHERE title = 'Business Analyst Intern' AND company_name = 'Fieldnote Consulting'
);
