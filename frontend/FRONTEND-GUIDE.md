# PlaceMate frontend hackathon guide

**Problem statement** — Smart Placement & Internship Portal with Skill-Gap Tracker  
**Hackathon** — Saturday, November 28, 2026  
**Your role** — Build and present the student experience.

A student should be able to find a relevant opportunity, see which required skills they already have, improve their profile as they learn, and track an application. Build and rehearse that journey first.

The image shows the project title. The student workflow, match formula, and API examples below are project design choices. Check the full organizer brief for mandatory roles, judging criteria, and rules about starter code before using these files at the event.

## 1. Run Spring Boot and React on Windows

Start MySQL and set `DB_PASSWORD` in the backend `.env` file. Set `DB_USERNAME` there if you use an account other than `root`. Then run Spring Boot in a PowerShell terminal with Java 17 or newer.

```powershell
Set-Location E:\PlaceMate\backend
.\mvnw.cmd spring-boot:run
```

Spring Boot listens on `127.0.0.1:8080` and uses the MySQL database configured in `src/main/resources/application.properties`. See the [secured workspace setup](../backend/README.md#secured-workspace) for sign-in and recruiter access.

For a temporary preview, run the following from the backend folder. It uses seeded data in an in-memory H2 database that resets when the backend stops.

```powershell
.\mvnw.cmd '-Dspring-boot.run.profiles=test' '-Dspring-boot.run.arguments=--server.port=8080' spring-boot:test-run
```

In a second terminal, install the frontend dependencies with Node.js 22.12 or newer and start Vite.

```powershell
Set-Location E:\PlaceMate\frontend
npm.cmd ci
npm.cmd run dev
```

Open [PlaceMate](http://127.0.0.1:8001/). Vite forwards requests under `/api` to Spring Boot. Set `PLACEMATE_BACKEND_URL` in the frontend terminal before starting Vite if Spring Boot runs on another local port.

To preview a production build locally with the same Spring Boot API, run the following in `frontend` and open [PlaceMate on port 8000](http://127.0.0.1:8000/).

```powershell
npm.cmd run build
npm.cmd start
```

If the frontend port is in use, set `$env:PORT = 8002` before starting Vite and open the address printed in the terminal. Press **Ctrl+C** in each terminal when you finish.

The optional Node demo runs with `npm.cmd run dev:demo`. To use the demo with the built frontend, run `npm.cmd run start:demo` after the build. It saves separate sample records under `%LOCALAPPDATA%\PlaceMate\demo-state.json` on Windows. The demo serializes writes to a shared state file. Set `PLACEMATE_STATE_FILE` to a new path for an independent rehearsal. If the demo reports busy after a forced shutdown, stop both demo servers before removing the state file’s `.lock` sidecar.

## 2. Understand what each screen does

| Screen | Student action | What you should be able to demonstrate |
| --- | --- | --- |
| Overview | Open the portal and choose a next step | See a short summary and reach opportunities or the skills tracker quickly. |
| Opportunities | Search, filter by type, and open a listing | See required skills. Apply with the saved profile résumé or attach a separate PDF or DOCX up to 5 MB. |
| Skill Gap | Select a target role and compare its requirements with your profile | See matched and missing skills, the match percentage, and how the result changes after updating your skills. |
| Applications | Review submitted applications | Find the role, company, current status, and any attached résumé. |
| Profile | Update skills and manage your résumé | See saved skills on the Skill Gap screen and upload, replace, download, or remove your profile résumé. |

Prioritize the complete student journey, match calculation, persistence, and the mobile layout. The secured Spring Boot profile adds sign-in and a recruiter-only posting API.

## 3. Learn the code in this order

| File | What to look for | First change to try |
| --- | --- | --- |
| `index.html` and `src/main.jsx` | Document metadata, the React root, and the stylesheet entry | Find where the app mounts and where the saved theme is applied. |
| `src/App.jsx` and `src/` | Navigation, React screens and components, and API interactions | Trace a profile change from the form through the API request to the updated match. |
| `src/learning-resources.js` | Learning links displayed by the skill tracker | Find which links are offered for a missing skill. |
| `matching.js` | Skill normalization and match calculation | Follow the comparison that places a required skill in the matched or missing list. |
| `styles.css` | The colors, spacing, layout, and responsive rules | Resize the browser and find the rule that changes how a card or screen fits. |
| `vite.config.js` | Frontend development and preview servers | Find the Spring Boot proxy and the optional demo mode. |
| `../backend/src/demo/api.cjs` | Demo API routes, request validation, and saved data | Trace a profile update from the API request to the state file. |
| `../backend/src/demo/data.mjs` | Sample student and opportunity records | Change a demo opportunity title, restart the server, and check the Opportunities screen. |
| `../backend/src/demo/serve.cjs` | Server for the built React app and demo API | Run the build instructions and confirm the API responds. |
| `assets/` | The dashboard illustration and browser tab icon | Find the illustration in the Overview component and its size rules in `styles.css`. |

Restore your practice edits before rehearsing. Then try these steps to understand the implementation.

1. **Follow the navigation.** Open each screen and watch the address after the `#` symbol. The frontend uses this fragment to select a view. Use Back and Forward to see how the browser participates in navigation.
2. **Trace one listing.** Find its data record, then follow the code that filters the list and renders each card. Open the listing and connect its displayed requirements to that record.
3. **Compare skills by hand.** Write down your sample student's skills and one target role’s requirements. Mark the overlap and check your result against the UI.
4. **Trace one application.** Attach a sample résumé and submit it from a listing. Open Applications, refresh, and download the saved attachment. Follow the code that checks for an existing application and updates the UI.
5. **Inspect an API request.** Open browser developer tools and use the Network panel to see what PlaceMate sends when saving a profile or submitting an application. Use fictional data for the demo.

## 4. Explain how the skill gap works

Treat the student's skills and the role’s required skills as sets. The intersection gives the matched skills. Requirements left over give the missing skills.

```text
match percentage = round(matched required skills / unique required skills × 100)
```

In the demo, Aarav Sharma has HTML, CSS, JavaScript, and Git. The Frontend Developer Intern role at PixelCraft Studio requires those four skills plus React and TypeScript. Aarav matches **4 of 6 skills**, which rounds to **67%**. After he adds React, he matches **5 of 6 skills**, which rounds to **83%**, and TypeScript remains missing. With zero requirements, display an unavailable match and explain that the role has no listed requirements. The percentage represents coverage of the listed skills.

When adding skills, trim outer whitespace, reject empty input, and compare normalized lowercase keys so `React`, `react`, and ` React ` count once. Keep a readable label for display. Apply the same normalization to profile skills and role requirements. Preserve meaningful characters in names such as C++, C#, and Node.js. Use an agreed alias map or shared skill IDs if your team needs `JS` and `JavaScript` to match. Render typed text as text or escape it before placing it in HTML. Recompute the match after a successful profile edit.

## 5. Agree on the team handoff

- **Frontend owner** — Own screen layout, navigation, keyboard and mobile usability, form validation, and loading, empty, and error states. Connect your app to the backend once the team agrees on the data format.
- **Backend owner** — Own authentication when needed, database records, validation, API responses, and enforcement of one application per student per opportunity.
- **Data or matching owner** — Agree on a skill vocabulary with the backend team. Supply role requirements, opportunities, and a few examples you can validate by hand. If the backend calculates the percentage, use its response consistently across screens.
- **Team lead or demo owner** — Confirm the judging format and what parts of the organizer brief are required. Run a complete demo rehearsal and time the presentation.

Share one sample student, one sample listing, and one application before wiring the frontend to the backend. Agree on field names, ID formats, type and status values, error codes, and who owns the match calculation. If one person covers multiple roles, assign the same responsibilities to that person.

### API contract

React uses these Spring Boot routes for the selected local workspace student.

| Action | Method and path | Data |
| --- | --- | --- |
| Create a student account | `POST /api/register` | JSON `name`, `email`, and password; the secured UI signs in after account creation |
| Sign in and out | `GET /api/csrf`, `POST /api/login`, `POST /api/logout` | Spring session and CSRF token |
| Load profile | `GET /api/me` | Student ID, name, program, year, skills, and optional résumé filename |
| Save profile | `PATCH /api/me` | Fields to update, such as `{"skills":["HTML","CSS","React"]}` |
| Save profile résumé | `PUT /api/me/resume` | Multipart field `resume` with a PDF or DOCX up to 5 MB |
| Manage profile résumé | `GET /api/me/resume`, `DELETE /api/me/resume` | Download or remove the current saved résumé |
| Load opportunities | `GET /api/opportunities` | Listings and required skills |
| Load applications | `GET /api/applications` | Applications for the workspace student |
| Submit an application | `POST /api/applications` | Multipart field `opportunityId` and either `resume` or `useProfileResume=true` |
| Download a résumé | `GET /api/applications/{id}/resume` | The attachment for an application belonging to this student |

In `src/api.js`, React maps `companyName`, `opportunityType`, and `requiredSkillsCsv` into the data used by role cards. It also maps `opportunityId` and `appliedAt` for the Applications screen. React calculates the skill match from the profile and requirement lists.

The local backend selects `placemate.student-id` if configured, or the first student ID in the database. In secured mode, the session determines the student.

Spring Boot saves changes through the existing repositories. A duplicate application returns HTTP `409`, which prompts React to refresh the list. The optional Node demo provides the same profile and application routes through its own data store.

## 6. Check the demo

- [ ] Start from a fresh browser session. Confirm the Overview and all five navigation items load.
- [ ] Use Back and Forward between two screens. Refresh while viewing each screen.
- [ ] Find an opportunity by searching for a real title or company shown in the demo. Try the internship and placement filters, then try a query with no matches and clear it.
- [ ] Open a listing, read the required skills, and close the details using the provided control. Try **Escape** if the details are presented in a dialog.
- [ ] Pick two different target roles. Check each skill count and percentage against a manual calculation.
- [ ] Add a missing skill with different capitalization or leading whitespace. Confirm that its visible match moves from missing to matched. Try adding it again and verify that the profile contains a single entry.
- [ ] Refresh and confirm the saved skill stays in the profile. Remove it if the profile controls offer removal, then check that the match updates again.
- [ ] Save a sample résumé under My Profile and apply to a role using it. Refresh and download the attachment from Applications. Replace the profile résumé and confirm the earlier application still has its original attachment. Try applying again and verify that the application stays a single entry.
- [ ] Use only the keyboard for a full journey. Check that focus remains visible, controls work with Enter or Space as expected, and form fields have accessible names.
- [ ] Use browser device emulation at about 390 px wide and check navigation, the search and filter controls, the skill lists, and the application details for overflow.
- [ ] Check the Console for errors. Repeat the demo on the presentation laptop with the same local URL and projector setup you expect to use.

## 7. Prepare for Saturday

| When | What to do |
| --- | --- |
| Monday, November 23 | Run PlaceMate, read the full organizer brief, and agree with your team on the student journey. |
| Tuesday, November 24 | Walk through `src/`, `../backend/src/demo/data.mjs`, and `matching.js`. Explain the skill-match formula out loud and trace one application in the code. |
| Wednesday, November 25 | Agree on the API contract and test the example payloads with the backend teammate. Check persistence and validation. |
| Thursday, November 26 | Run the keyboard and mobile tests. If the team API is ready and the rules allow advance work, test the read flows and then the write flows against it. |
| Friday, November 27 | Finish the test checklist, rehearse with a teammate, and write down which data and flows will be live during the presentation. |
| Saturday, November 28 | Confirm your check-in and submission times. Start with a known demo state, verify the core journey, and save time for integration testing, the final rehearsal, and submission. |

### A 90-second demo script

1. **0–15 seconds.** “Students need to know which opportunities fit their current skills and what to learn next. PlaceMate puts that information in one place.” Open Opportunities.
2. **15–35 seconds.** Search for **PixelCraft Studio**, open **Frontend Developer Intern**, and point to the required skills.
3. **35–65 seconds.** Click **Compare skills**. Say “Aarav has four of the six required skills, so he matches 67%. React and TypeScript are missing.” Click **Edit skills**, add **React**, save, and click **View skill gap**. Say “He now has five of six, or 83%. TypeScript is still missing.”
4. **65–90 seconds.** Click **View role**, attach a sample résumé, and submit a practice application. Show the saved entry and résumé link on Applications.

**Ready to present** means a teammate can follow the core journey using only the screen and your spoken instructions.

## Dashboard illustration

The built-in ImageGen tool produced the source image for [the dashboard illustration](./assets/hero.png) and [the browser icon](./assets/favicon.png).

> Use case: stylized-concept. Asset type: transparent cutout hero illustration for the right third of PlaceMate, a premium university career dashboard with a dark royal purple background. Create a compact, beautifully art-directed 3D still life showing a large lilac circular archery target with concentric rings and a cool mint arrow neatly embedded in the bullseye, standing on a softly rounded lavender platform. Two small floating lilac and mint sparkles balance the visual. Three-quarter front view, the target is subtly angled. Soft clay and frosted-glass materials, studio lighting from the upper left, pale violet, white and mint details that contrast on a purple site background. Compact centered silhouette with generous clear pixel margins for cropping, suitable for a 400×220 website placement. Genuine fully transparent backdrop. Only these objects, no lettering, no numbers, no logos, no interfaces, no watermark.
