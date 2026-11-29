# PlaceMate

PlaceMate is a student career workspace for exploring opportunities, comparing profile skills with role requirements, tracking applications, and saving a résumé.

## Project structure

```text
PlaceMate/
├── backend/                 Spring Boot REST API and MySQL integration
│   ├── src/main/java/       API controllers, services, models, and security
│   ├── src/main/resources/  Spring configuration and database scripts
│   ├── src/test/java/       Backend tests
│   ├── .env                 Local database credentials (create this file)
│   └── pom.xml
└── frontend/                React application
    ├── src/                 React app, pages, and API client
    ├── assets/              Images and other frontend assets
    ├── index.html
    ├── matching.js          Role skill-match calculation
    ├── styles.css
    ├── package.json
    └── vite.config.js
```

## Technologies

- React and JavaScript
- Vite
- Java and Spring Boot
- MySQL
- Maven

## Requirements

- Node.js 22.12 or newer
- Java 17 or newer (Java 21 is recommended)
- MySQL

## Configure the database

1. Start MySQL.
2. Create or use the `placement_tracker` database.
3. Create `backend/.env` with your own MySQL credentials:

```env
DB_USERNAME=root
DB_PASSWORD=replace_with_your_mysql_password
```

Keep your real password private. Do not commit `.env` to Git or share it publicly.

The secured backend uses this database URL:

```text
jdbc:mysql://localhost:3306/placement_tracker
```

The secured backend applies the database setup script during startup.

## Run the project on Windows

Open two PowerShell terminals.

### Terminal 1: Start the backend

```powershell
cd E:\PlaceMate\backend
.\mvnw.cmd '-Dspring-boot.run.profiles=secured' spring-boot:run
```

The backend API runs at:

```text
http://localhost:8080
```

### Terminal 2: Start the frontend

```powershell
cd E:\PlaceMate\frontend
npm install
npm run dev
```

Open the local address printed by Vite. In the current configuration, it is:

```text
http://127.0.0.1:8001
```

Keep both terminals running while using the application. The frontend sends `/api` requests to the backend.

## Main features

- Student sign-in and account registration
- Student profile with skills and optional CGPA or percentage
- Résumé upload, download, replacement, and deletion
- Opportunity listings and skill-gap comparisons
- Application submission for roles with a match of 60% or higher
- Sample opportunity listings for development

## API overview

The frontend communicates with the backend through these API routes:

- `GET /api/csrf` — obtain a CSRF token
- `POST /api/register` — create a student account
- `POST /api/login` and `POST /api/logout` — manage the session
- `GET /api/me` and `PATCH /api/me` — read or update the profile
- `/api/me/resume` — upload, download, or delete the saved résumé
- `GET /api/opportunities` — list opportunities
- `GET /api/opportunities/{id}/skill-gap` — compare profile skills with a role
- `GET /api/applications` and `POST /api/applications` — view or submit applications

## Build and verify

Build the frontend:

```powershell
cd E:\PlaceMate\frontend
npm run build
```

Run the backend tests:

```powershell
cd E:\PlaceMate\backend
.\mvnw.cmd test
```
