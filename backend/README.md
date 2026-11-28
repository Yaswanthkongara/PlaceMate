# PlaceMate backend

PlaceMate uses Spring Boot, Java 17 or newer, and MySQL. The backend listens on `127.0.0.1:8080` and React sends requests through the same-origin Vite proxy.

## Local workspace

Start MySQL and fill in `DB_PASSWORD` in the backend `.env` file. Set `DB_USERNAME` there if you use an account other than `root`. Use plain `NAME=value` lines and enter values without surrounding quotes. Write a literal backslash as `\\`. Values already set in PowerShell take precedence.

Run Spring Boot from the backend folder so it can find `.env`.

```powershell
.\mvnw.cmd spring-boot:run
```

This mode selects a student by `placemate.student-id` or uses the first student by ID. It seeds sample accounts and listings. Keep it on loopback for individual testing.

## Secured workspace

The `secured` profile requires sign-in. Students access their own profiles and applications. Opportunity creation requires a recruiter account, and the backend assigns the listing owner. The sign-in screen also lets students create an account; new accounts receive the `STUDENT` role and can only access their own workspace. Before Hibernate validates the schema, startup widens both résumé content columns to `LONGBLOB`, preserving their existing data. The MySQL account needs `ALTER` permission on those two tables.

New student passwords must contain at least 12 UTF-8 bytes and no more than 72 UTF-8 bytes. The app hashes passwords before saving them. It never accepts a role from the public registration form.

Use an existing PlaceMate schema and a dedicated MySQL account with read, write, and `ALTER` access to the résumé tables. Set `DB_USERNAME` and `DB_PASSWORD` in the backend `.env` or terminal. The secured profile validates the schema and skips sample data. If you are setting up a fresh database, prepare the schema with a database administration account first. Set `SPRING_DATASOURCE_URL` in the terminal if you use a different database URL.

If you are upgrading an existing secured MySQL schema, apply these additions with a database administration account before restarting. Local mode creates the tables during its normal schema update.

```sql
CREATE TABLE IF NOT EXISTS application_resumes (
    application_id BIGINT NOT NULL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    content LONGBLOB NOT NULL,
    CONSTRAINT fk_application_resume_application
        FOREIGN KEY (application_id) REFERENCES applications (id)
);

CREATE TABLE IF NOT EXISTS student_resumes (
    student_id BIGINT NOT NULL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    content LONGBLOB NOT NULL,
    CONSTRAINT fk_student_resume_student
        FOREIGN KEY (student_id) REFERENCES users (id)
);
```

Set up a student or recruiter account by running the following from the backend folder. This sets the password for an existing email and keeps its ID and role. For a new email, set the name and choose `STUDENT` or `RECRUITER`. Use a password with at least 12 characters and at most 72 UTF-8 bytes.

```powershell
$env:PLACEMATE_ACCOUNT_EMAIL = Read-Host 'PlaceMate account email'
$env:PLACEMATE_ACCOUNT_NAME = Read-Host 'Name for a new account'
$env:PLACEMATE_ACCOUNT_ROLE = Read-Host 'Role for a new account (STUDENT or RECRUITER)'
$env:PLACEMATE_ACCOUNT_PASSWORD = [System.Net.NetworkCredential]::new('', (Read-Host 'PlaceMate account password' -AsSecureString)).Password
.\mvnw.cmd '-Dspring-boot.run.profiles=secured,account-setup' spring-boot:run
Remove-Item Env:PLACEMATE_ACCOUNT_PASSWORD
```

Start the secured backend and open the frontend at `http://127.0.0.1:8001`. The workspace sign-in form accepts a student account. Recruiters post opportunities through the API.

```powershell
.\mvnw.cmd '-Dspring-boot.run.profiles=secured' spring-boot:run
```

For a shared deployment, serve the built frontend and proxy `/api` over the same HTTPS origin. Set `SERVER_SERVLET_SESSION_COOKIE_SECURE=true` and keep Spring Boot behind the proxy. Have the proxy overwrite forwarded headers with the public host and HTTPS scheme.

## API

| Method and path | Purpose |
| --- | --- |
| `GET /api/me`, `PATCH /api/me` | Read the student profile or update selected fields. Profiles with a saved résumé include `resumeName` |
| `PUT /api/me/resume` | Upload or replace the profile résumé. Send a multipart `resume` field with a PDF or DOCX up to 5 MB |
| `GET /api/me/resume`, `DELETE /api/me/resume` | Download or remove the saved résumé for the workspace student |
| `GET /api/opportunities` | List opportunities, optionally filtered by `type` |
| `POST /api/opportunities` | Create a listing with `title`, `companyName`, and `opportunityType`. Also accepts `compensationText` and `requiredSkillsCsv` |
| `GET /api/opportunities/recommended` | List opportunities by skill match |
| `GET /api/opportunities/{id}/skill-gap` | Get matched and missing skills. The score is `null` for zero requirements |
| `GET /api/applications` | List the student's applications. Records with an attachment include `resumeName` |
| `POST /api/applications` | Submit `multipart/form-data` with `opportunityId` and either a `resume` file (PDF or DOCX up to 5 MB) or `useProfileResume=true`. A duplicate returns `409` |
| `GET /api/applications/{id}/resume` | Download an application attachment belonging to the workspace student |
| `PUT /api/students/{studentId}/skills` | Replace skills using a required `skillsCsv` string |
| `POST /api/register` | Create a student account from `name`, `email`, and `password` |
| `GET /api/csrf`, `POST /api/login`, `POST /api/logout` | Session endpoints in the secured profile |

Run integration tests against disposable H2 with `.\mvnw.cmd test`.

Each application saves its own copy of the résumé. Updating or removing the profile résumé preserves the files attached to earlier applications.
