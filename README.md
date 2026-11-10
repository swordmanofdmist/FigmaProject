# Mentor Token — Missions 2 and 3

Next.js frontend and a JavaScript Express/MongoDB backend. Mission 2 supplies registration and JWT authentication. Mission 3 implements the requirements from the first five pages of `мисија3.pdf`: a combined user collection, job and application collections, CRUD, linked records, and Postman examples. The authenticated account's role selects a distinct startup or mentor dashboard at `/dashboard`.

## Run locally

**Both servers must be running:** `npm run dev` starts only the frontend. In a second terminal at the project root, run `npm run dev:api`. The API loads `backend/.env` regardless of the launch directory. Check <http://127.0.0.1:3001/api/health>: HTTP 200 means the API is connected to MongoDB; HTTP 503 means the database is unavailable. A connection refusal means the API is not running. Run backend tests from the root with `npm run test:api`.

1. Start MongoDB. With Docker Desktop running, run `docker compose up -d` from this folder. The database is stored in a persistent Docker volume. You can also use a local MongoDB installation or MongoDB Atlas.
2. In `backend`, run `npm install`. Copy `.env.example` to `.env` if it does not exist. Set `MONGODB_URI` to your database and `JWT_SECRET` to a random secret of at least 32 characters. Generate a secret with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
3. In one terminal, run `npm run dev` from `backend`. The API listens on port 3001.
4. In a second terminal, run `npm install` and `npm run dev` from this folder. Open <http://localhost:3000/register>, create an account, then log in.

The frontend proxies `/api/*` to `http://127.0.0.1:3001`, so no CORS setup is needed. To use another API address, copy the root `.env.example` to `.env.local`, change `BACKEND_URL`, and restart Next.js. Serve the frontend over HTTPS in production and run the backend alongside it or behind a private reverse proxy.

The development script uses Turbopack. This workspace disables Console Ninja's automatic Next.js and Webpack integration in `.vscode/settings.json`. Its injected hooks were removed from the local Next.js installation. If Console Ninja is still active in an existing VS Code session, reload its window so the extension reads the workspace settings. Registration displays explicit validation errors. Use Show password to check your input; the password is preserved when moving between registration steps.

## Backend files

- `server.js`: loads configuration, connects MongoDB, starts the API.
- `app.js`: Express setup and error responses.
- `models/User.js`: the MongoDB user schema.
- `models/Job.js` and `models/Application.js`: jobs and the application records connecting mentors, jobs and startups.
- `controllers/authController.js`: register, login, current user and logout.
- `controllers/workspaceController.js`: profile, job and application CRUD, ownership checks, responses, progress and deletion cleanup.
- `middleware/auth.js`: validates sessions against the database and enforces startup-only operations.
- `middleware/loadRecord.js`: validates route IDs and loads the user, job or application once before its controller runs.
- `routes/authRoutes.js` and `routes/workspaceRoutes.js`: map URLs to controller functions.

The dashboard code is organized into `app/dashboard/DashboardApp.tsx` (views and state), `components.tsx` (shared controls), `forms.tsx` (profile/job/application forms), and `dashboard.css` (dashboard styles). Shared public-page styles remain in `app/globals.css`. API calls and record types are in `app/lib/workspace.ts`.

Users have `email`, `username`, a hashed `password`, and `role` (`startup` or `mentor`). Optional profile fields from the existing registration form are saved too. Email and username are unique and normalized to lowercase. Plaintext passwords are never stored or returned.

| Method | Endpoint | Result |
| --- | --- | --- |
| POST | `/api/auth/register` | Saves a user in MongoDB; returns the public user. |
| POST | `/api/auth/login` | Checks the password; returns `{ message, token, user }` and sets an HttpOnly cookie. |
| GET | `/api/auth/me` | Returns the logged-in user; accepts the cookie or `Authorization: Bearer <token>`. |
| POST | `/api/auth/logout` | Clears the session cookie. |

Register body:

```json
{
  "email": "founder@example.com",
  "username": "founder",
  "password": "Launch123!",
  "role": "startup"
}
```

Log in with `{ "email": "founder@example.com", "password": "Launch123!" }`. The returned JWT expires after one day. View it in the browser's Network tab under the login response, or test the endpoint using Postman. The dashboard checks the session on the server; logout clears the cookie and returns to login.

## Mission 3: first five pages

The PDF explicitly permits one combined collection or separate mentor/startup collections. This project keeps the existing `users` collection and its `role` field (the PDF calls the discriminator `type`), so existing accounts continue to work. Mentors have `phone`, `skills`, `desc` and `acceptedJobs`; startups have `phone`, `representative`, `address` and `jobsPosted`. New profile fields and reference arrays have defaults; existing users can complete their profiles in My Profile.

Jobs have `companyId`, `title`, `description`, `skillsRequired` and `status` (`Direct` or `Open`). Applications have `jobId`, `mentorId`, `companyId`, `applicationType` (`mentorToCompany` or `companyToMentor`), `status` (`pending`, `accepted`, `rejected`) and `acceptedStatus` (`done`, `rejected`, `in progress`). `acceptedStatus` only controls work after acceptance. A unique job/mentor index prevents duplicate applications or offers for the same pair.

Creating a job adds it to the startup's `jobsPosted`. Accepting an application or offer adds the job to the mentor's `acceptedJobs`. Deleting a job removes related applications and both reference arrays. Deleting a startup also removes its jobs; deleting a mentor removes their applications while keeping startup jobs. These are separate MongoDB writes, suitable for this course project; deployments needing atomic changes across collections should use MongoDB transactions on a replica set.

Startups see their own jobs, applicants, sent offers, actual mentor rankings and startup metrics. They can publish jobs, edit/delete them, offer existing jobs to registered mentors and accept/reject incoming applications. Mentors see open jobs, incoming offers, their applications and assigned work. They can apply to open jobs and accept/reject incoming offers. Direct jobs are visible only to their startup and invited mentors. Both participants can update accepted work progress. Only a sender can edit their pending message; either participant can remove a pending/rejected application. Accepted work is retained for progress tracking until its job or related account is deleted.

All dashboard records come from MongoDB, including empty states, counts and mentor rankings. No sample jobs, fictional users, static charts or local-only mutations are used. Startup and mentor navigation and available actions differ. The API independently enforces ownership and roles. A profile update cannot change roles, passwords, ownership IDs or relationship arrays. Public profile responses omit email, phone, password and address; an account owner can read their own contact details. Account deletion requires password confirmation.

| Method | Endpoint | Result |
| --- | --- | --- |
| POST | `/api/auth/register` | Create a mentor or startup in the combined user collection. |
| GET | `/api/users?role=mentor` | List public profiles; role filter also accepts `startup`. |
| GET | `/api/users/:id` | Read a public profile or the owner's full profile. |
| PATCH | `/api/users/:id` | Update the authenticated owner's role-specific profile fields. |
| DELETE | `/api/users/:id` | Delete own account; JSON body requires `password`. |
| GET / POST | `/api/jobs` | List role-visible jobs / create a startup-owned job. |
| GET / PATCH / DELETE | `/api/jobs/:id` | Read a visible job / update or delete an owned job. |
| GET / POST | `/api/applications` | List own applications and offers / apply or offer a job. |
| GET / PATCH / DELETE | `/api/applications/:id` | Read a participant's record / edit message, respond, update progress / remove unaccepted record. |

Protected endpoints accept the HttpOnly session cookie or `Authorization: Bearer <token>`. An explicit Bearer header takes precedence over cookies, which lets Postman switch between roles. The server derives company, mentor and application direction from the session and job, rather than trusting ownership fields in the request.

## Postman walkthrough

Import `backend/postman/mission3.postman_collection.json`. Set its `baseUrl` collection variable to `http://127.0.0.1:3001` (or `http://localhost:3000` through Next.js). Start the API and MongoDB, then run the folders in order. The first request creates a fresh `runId`; all token and ID variables are captured automatically.

Folders 1–4 create two startups, two mentors, two jobs, a mentor application and a company offer, then demonstrate profile updates, acceptance and saved progress. Stop there to inspect the records in MongoDB or log in with `startup-one+<runId>@example.com` / `mentor-one+<runId>@example.com` and password `Launch123!`. The `runId` is shown in the collection variables. Folder 5 demonstrates application/job deletion. Folder 6 deletes only the four demo accounts created by that run. Running the entire collection performs the walkthrough and cleanup automatically.

## Check the work

- From this folder: `npm run build` and `npm run lint`.
- From `backend`: `npm test`. Isolated real MongoDB tests cover authentication, profile/job/application CRUD, both application directions, role and ownership restrictions, private direct offers, duplicate prevention, status transitions, relationship arrays, deletion cleanup and the Postman request sequence. The test database is removed afterward. The first run downloads the MongoDB test binary.
- With the frontend running on port 3000 and port 3001 free: run `npm test` from this folder (requires Microsoft Edge). It starts temporary test APIs/databases and verifies registration/login/logout, distinct dashboards, job creation/edit/delete, mentor applications, message edits, acceptance, saved progress, direct offers and profile persistence on desktop and mobile. Screenshots are saved in `TestResults/mission3-*.png`; all test database records are removed afterward. `npm test -- --auth-only` runs only authentication checks; `npm run test:workspace` runs only workspace checks.
- For a separate browser-test instance, `TEST_APP_URL` and `TEST_API_PORT` override those default test addresses. The separate frontend must forward `/api/*` and configure `BACKEND_URL` to the same test API port. This allows testing alongside the normal application.
- With both the frontend and backend running: `npm test -- --live` checks the configured MongoDB database and the real HTTP endpoints. It creates or reuses the startup test account `testuser@example.com` (username `semos-test`, password `Launch123!`) and keeps it in your database so you can log in manually. This checks public pages, password hashing, duplicate accounts, invalid login, JWTs, dashboard access, refresh and logout without launching a browser.
- With the frontend running: `node TestResults/smoke.mjs --registration` checks registration in desktop and mobile browsers using simulated API responses, including validation, password preservation and retrying a failed request. Add `--live` with the real backend running to also register or reuse `registration-check@example.com` (username `registration-check`, password `Launch456!`) in the configured database, verify the password hash and log in through the browser. That test account is retained.

## Private GitHub repository

The mission also asks for a private GitHub repository. If GitHub CLI authentication is valid, run these commands from this folder:

```powershell
git init
git add .
git commit -m "Complete mission 2 MongoDB authentication"
gh repo create mentor-token-mission2 --private --source . --push
```

`.gitignore` excludes environment files, dependencies, database files and build output. Never commit `.env` or share the JWT secret. Repository creation requires a working GitHub login (`gh auth login`).

References: [Mongoose validation](https://mongoosejs.com/docs/validation.html), [Express API](https://expressjs.com/en/5x/api.html).
