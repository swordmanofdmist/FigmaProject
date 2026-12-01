# Mentor Token — Missions 2 and 3

Next.js frontend and a JavaScript Express/MongoDB backend. Mission 2 supplies registration and JWT authentication. Mission 3 implements the requirements from the first five pages of `мисија3.pdf`: a combined user collection, job and application collections, CRUD, linked records, and Postman examples. The authenticated account's role selects a distinct startup or mentor dashboard at `/dashboard`.

## Run locally

**One command starts the site and API:** run `npm run dev` from the project root. Both use <http://127.0.0.1:3000>. Check <http://127.0.0.1:3000/api/health> for database readiness. The API loads `backend/.env` regardless of the launch directory. Run backend tests from the root with `npm run test:api`.

1. Start MongoDB. With Docker Desktop running, run `docker compose up -d` from this folder. The database is stored in a persistent Docker volume. You can also use a local MongoDB installation or MongoDB Atlas.
2. In `backend`, run `npm install`. Copy `.env.example` to `.env` if it does not exist. Set `MONGODB_URI` to your database and `JWT_SECRET` to a random secret of at least 32 characters. Generate a secret with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
3. In this folder, run `npm install` and `npm run dev`. Open <http://127.0.0.1:3000/register>, create an account, then log in.

The Node server routes `/api/*` to Express and all other requests to Next.js on the same port. To use a different port, set `WEB_PORT` before starting the server. For production, run `npm run build` then `npm start` and put the server behind HTTPS.

Development uses nodemon to restart the combined server when backend source or `backend/.env` changes. Next.js continues to handle frontend hot reloads. Only backend paths are watched by nodemon, so generated Next.js files cannot cause restart loops. After changing the startup command or installing dependencies, stop the old process once and run `npm run dev` again.

The development script uses Turbopack. This workspace disables Console Ninja's automatic Next.js and Webpack integration in `.vscode/settings.json`. Its injected hooks were removed from the local Next.js installation. If Console Ninja is still active in an existing VS Code session, reload its window so the extension reads the workspace settings. Registration displays explicit validation errors. Use Show password to check your input; the password is preserved when moving between registration steps.

## Backend files

To add the 2026 job activity history to existing demo accounts, run `npm run seed:jobs` (or preview with `npm run seed:jobs -- --dry-run`). It adds 261 jobs plus related applications and offers dated January–November 2026, using the three existing demo startups and six existing demo mentors. It creates no accounts and stops before writing if a required account is missing. Repeated runs preserve edits and skip existing records. The original `npm run seed` command is separate and can create demo accounts.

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

Registration also supports an optional picture for either role. On the setup step, choose an image to preview it, or continue without one. `POST /api/auth/register` accepts either the existing JSON body or multipart form data with a `details` JSON field and one optional `picture` file (JPG/PNG/WebP, up to 5 MB). The image is validated and normalized before the account is saved, so invalid uploads create no account.

Both roles can choose a local picture under **My Profile > Change picture**. JPG, PNG and WebP files up to 5 MB save automatically. The authenticated owner-only `PUT /api/users/:userId/picture` accepts the image as a binary request body; Sharp validates and converts it to a 512px square WebP without photo metadata, stored in MongoDB. Authenticated `GET /api/users/:userId/picture` serves it. Profile and related job/application responses include only a picture version, keeping image bytes out of list payloads.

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

Import `backend/postman/mission3.postman_collection.json`. Set its `baseUrl` collection variable to `http://127.0.0.1:3000`. Start the app and MongoDB, then run the folders in order. The first request creates a fresh `runId`; all token and ID variables are captured automatically.

Folders 1–4 create two startups, two mentors, two jobs, a mentor application and a company offer, then demonstrate profile updates, acceptance and saved progress. Stop there to inspect the records in MongoDB or log in with `startup-one+<runId>@example.com` / `mentor-one+<runId>@example.com` and password `Launch123!`. The `runId` is shown in the collection variables. Folder 5 demonstrates application/job deletion. Folder 6 deletes only the four demo accounts created by that run. Running the entire collection performs the walkthrough and cleanup automatically.

## Check the work

- From this folder: `npm run build` and `npm run lint`.
- From `backend`: `npm test`. Isolated real MongoDB tests cover authentication, profile/job/application CRUD, both application directions, role and ownership restrictions, private direct offers, duplicate prevention, status transitions, relationship arrays, deletion cleanup and the Postman request sequence. The test database is removed afterward. The first run downloads the MongoDB test binary.
- After `npm run build`, run `npm test` from this folder (requires Microsoft Edge). It starts a combined server on port 3100 with a temporary database and verifies registration/login/logout, distinct dashboards, job creation/edit/delete, mentor applications, message edits, acceptance, saved progress, direct offers and profile persistence on desktop and mobile. Screenshots are saved in `TestResults/mission3-*.png`; all test database records are removed afterward. `npm test -- --auth-only` runs only authentication checks; `npm run test:workspace` runs only workspace checks.
- Set `TEST_APP_URL` to use a different local address for the browser-test server.
- With the app running: `npm test -- --live` checks the configured MongoDB database and the real HTTP endpoints. It creates or reuses the startup test account `testuser@example.com` (username `semos-test`, password `Launch123!`) and keeps it in your database so you can log in manually. This checks public pages, password hashing, duplicate accounts, invalid login, JWTs, dashboard access, refresh and logout without launching a browser.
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

## Cohere chat and job descriptions

1. Create an API key in the [Cohere dashboard](https://dashboard.cohere.com/api-keys).
2. Add it to the existing `backend/.env` locally, preserving the database and JWT settings:

   ```dotenv
   COHERE_API_KEY=your-key-here
   COHERE_MODEL=command-a-03-2025
   ```

   Do not put the key in a `NEXT_PUBLIC_` variable or paste it into chat. `backend/.env` is ignored by Git. The model is optional and must be available to your Cohere account.
3. Start `npm run dev` from the root. Saving `backend/.env` restarts the development server; production requires a manual restart.
4. Open **Chat with Cohere** on the landing page (no login needed) or from your dashboard, and ask, for example, "How do I find a mentor?" or "How does this project's backend work?" If the panel was already open while you added the key, click **Check again**.

Landing-page chat uses public `GET /api/public/chat/status` and `POST /api/public/chat`; it opens on the same page and needs neither a session nor MongoDB. Public messages are limited to 20 per IP per 10 minutes in each server process. Dashboard chat continues to use authenticated `GET /api/chat/status` and `POST /api/chat`. Status reports only whether a key is present, not whether Cohere has accepted it. Invalid keys, model access, usage limits and timeouts produce specific messages when a request is sent. A "Route not found" response means an older server is still running; stop it and relaunch `npm run dev`.

The server sends a curated guide from `backend/data/projectContext.js`, visitor context or the signed-in role, and up to two recent exchanges to Cohere. This lets it explain the features and architecture without uploading the repository or private database records. It cannot inspect live jobs/accounts or perform actions. Keep the guide updated when the project changes. Conversations live in the current browser component and reset on refresh.

In the startup dashboard, create a job, enter a title and choose **Draft description with Cohere** while the description is empty. Only the title and drafting instructions are sent to Cohere. Edit the returned text before saving the job. Chat and drafting share the same server-side key and use [Cohere's v2 Chat API](https://docs.cohere.com/reference/chat).

Run `npm run test:api` to check provider error handling and authenticated chat/drafting routes using a mocked Cohere response. These tests never spend real Cohere credits. A real response can only be verified after a valid key has been configured.
