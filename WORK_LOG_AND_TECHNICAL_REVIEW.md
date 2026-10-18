# Mentor Token: implementation log and senior engineering review

**Project:** Mentor Token, `FigmaProject`  
**Date:** 16 October 2026  
**Scope:** The mentor/startup dashboard separation, implementation of the first five pages of Mission 3, and this documentation request.  
**Review lens:** The design, maintenance, reliability, and delivery standards expected of a software engineer with approximately 15 years of professional experience.

This document explains what was changed, why it was changed, how the program works, what was verified, and where the implementation still needs improvement. It is a record of the work performed in this conversation. It does not attribute the entire existing project or its earlier authentication implementation to this work.

Completed work and future recommendations are identified separately. The assessment is based on the local source code, the supplied PDF, and the implementation's recorded test results. It is not a production security audit or a performance benchmark.

## 1. Outcome and professional assessment

The project now supports two distinct authenticated workspaces at `/dashboard`. A startup manages its own jobs, sends offers, and reviews mentor applications. A mentor browses open jobs, applies, responds to offers, and tracks accepted assignments. MongoDB stores these actions and supplies the dashboard data.

The strongest improvement is the connection between the interface, the authorization rules, and persistent records. A different screen alone would not have satisfied the requirement: the backend must also reject actions that the current account is not allowed to perform.

My assessment is that the implementation is a functional course-project delivery with meaningful integration tests. Its current design is understandable and appropriately compact for that scope. It needs further work before a public production launch, particularly around transactional consistency, concurrent changes, abuse protection, lifecycle rules, and operational support. Passing tests establish the behaviors those tests exercise; they do not establish readiness for every deployment condition.

## 2. Starting point: what already existed

The initial inspection found a Next.js frontend and an Express/Mongoose backend. Registration, login, JWT issuance, a session cookie, and a server check protecting `/dashboard` already existed. The user model already had a `role` field accepting `startup` or `mentor`.

However, the dashboard rendered the same startup-oriented experience for both roles. Its sample data included fictional mentors, jobs, rankings, and company details. Several actions changed React state or displayed a notification without saving a corresponding business record. Refreshing the page could therefore discard the apparent result.

The previous README described Mission 2. It explicitly treated persistent jobs and separate mentor permissions as outside that earlier mission. That description became outdated when the requested scope expanded to Mission 3.

| Area | Starting behavior | Result of this implementation |
| --- | --- | --- |
| Account roles | Stored during registration | Used to select views and enforce API permissions |
| Dashboard | Shared startup-oriented interface | Separate startup and mentor experiences |
| Jobs | Sample records and prototype actions | MongoDB records with create, read, update, and delete operations |
| Mentor directory | Fictional profiles | Registered mentor profiles returned by the API |
| Applications and offers | Prototype/local state | Persistent links between jobs, startups, and mentors |
| Progress | Displayed sample statuses | Saved progress on accepted applications |
| Statistics | Fixed numbers and a static chart | Counts derived from current records |
| API forwarding | `/api/auth/*` only | `/api/*`, including the new workspace endpoints |
| Documentation | Mission 2 instructions | Mission 3 behavior, endpoints, tests, and Postman walkthrough |

The workspace was not a Git repository when inspected. Consequently, this report uses the conversation and source inspection as its work record; it does not claim a commit history, branch, pull request, or deployed release.

## 3. Interpretation of the PDF's first five pages

The supplied file was `мисија3.pdf`, under the user's local mission directory. The implementation scope was its first five pages. Requirements were extracted locally; later pages were not treated as additional implementation requirements.

### 3.1 Requirement mapping

| PDF content | Requirement understood | Implementation |
| --- | --- | --- |
| Page 1 | A possible combined collection for mentors and startups, with shared and role-specific fields | Extended the existing `User` model |
| Page 2 | Choose a combined or separate user model; create jobs and applications; provide CRUD; create example records through Postman | Kept one user collection, added two models and protected CRUD routes, and supplied a runnable collection |
| Page 3 | Mentor profile example with phone, skills, description, and accepted job references | Added `phone`, `skills`, `desc`, and `acceptedJobs` |
| Page 4 | Startup profile example and job model with ownership, description, skills, and `Direct`/`Open` status | Added startup job references and the `Job` model |
| Page 5 | An application links a mentor, job, and company; direction and accepted-work status use enumerated values | Added the `Application` model and both application directions |

Some business rules required interpretation. The examples specify the shape of the records, but do not fully define issues such as who can respond, whether completed work can be reopened, or whether several mentors can work on one job. This implementation makes those decisions explicitly in controllers. The remaining product questions are discussed later in this report.

### 3.2 Why the existing user collection was retained

The PDF allows either one combined collection or separate mentor/startup collections. The existing application already used one collection, one authentication flow, and a `role` discriminator. Keeping that structure avoided an unnecessary account migration and duplicate login logic.

The PDF calls the discriminator `type`; this project retains `role`. Both distinguish the two account types. This naming choice should be explained to an evaluator rather than hidden. If an external integration eventually requires the exact PDF property names, an explicit API mapping would be preferable to silently renaming persisted fields.

**Engineering judgment:** Separate collections should follow different security, lifecycle, or query needs. Their existence should not be driven solely by the fact that two interfaces look different. For the current application, the combined collection is a reasonable choice.

## 4. Architecture and request flow

```mermaid
flowchart LR
    Browser[Browser: mentor or startup workspace]
    Next[Next.js: pages and API forwarding]
    API[Express: authentication and workspace routes]
    Rules[Controllers: ownership and lifecycle rules]
    DB[(MongoDB: users, jobs, applications)]
    Browser --> Next
    Next --> API
    API --> Rules
    Rules --> DB
    DB --> Rules
    Rules --> API
    API --> Next
    Next --> Browser
```

The server page in [app/dashboard/page.tsx](app/dashboard/page.tsx) checks the `mentor_token` cookie and calls the account API before rendering the dashboard. The client component receives the authenticated account and loads its workspace records.

The frontend uses same-origin `/api/...` requests. [next.config.ts](next.config.ts) forwards them to the configured backend, defaulting to `http://127.0.0.1:3001`. This gives the browser one application origin during local development.

Protected backend routes validate the session and load the current user from MongoDB. Controllers then check the user's role, record ownership, participation, and applicable status rules before modifying data.

The existing JavaScript backend was retained. A separate TypeScript conversion, service framework, or repository abstraction was not introduced. The frontend continues using the project's existing TypeScript setup.

Before the application changes, the installed Next.js guides were read as required by [AGENTS.md](AGENTS.md). The relevant material covered layouts/pages, server/client components, and client navigation with `useRouter`.

## 5. Data model and relationships

```mermaid
erDiagram
    USER ||--o{ JOB : "startup posts"
    USER ||--o{ APPLICATION : "mentor participates"
    USER ||--o{ APPLICATION : "startup participates"
    JOB ||--o{ APPLICATION : receives
```

`USER` represents both roles. The diagram expresses intended business relationships; MongoDB does not enforce these references like relational foreign keys. The application code must check and maintain them.

### 5.1 Combined users

Source: [backend/models/User.js](backend/models/User.js).

The existing fields include email, username, password hash, role, name, startup representative/address, and the earlier `mentorEmail` field. Email and username remain unique and normalized. Passwords remain excluded from ordinary model queries.

The new fields support the PDF's profile and relationship requirements:

| Field | Purpose | Relevant validation or behavior |
| --- | --- | --- |
| `phone` | Contact detail | Trimmed string, maximum 60 characters |
| `skills` | Mentor expertise | At most 30 entries, each at most 80 characters |
| `desc` | Mentor introduction | Trimmed string, maximum 4,000 characters |
| `acceptedJobs` | Jobs accepted by a mentor | Array of references to `Job` |
| `jobsPosted` | Jobs posted by a startup | Array of references to `Job` |

Registration accepts the additional profile information. Role-specific profile updates use an allowlist: mentors can update name, phone, skills, and introduction; startups can update name, phone, representative, and address. Ordinary profile updates do not change role, password, or relationship arrays.

This is application-level separation within one schema. The schema itself contains both roles' fields. Existing records receive schema defaults when loaded, but this work did not perform a bulk migration that rewrote every historical document.

### 5.2 Jobs

Source: [backend/models/Job.js](backend/models/Job.js).

| Field | Meaning |
| --- | --- |
| `companyId` | Reference to the startup owning the job; indexed |
| `title` | Required trimmed title, maximum 160 characters |
| `description` | Required trimmed description, maximum 5,000 characters |
| `skillsRequired` | Up to 30 skill entries, each at most 80 characters |
| `status` | `Open` or `Direct`; defaults to `Open` |
| Timestamps | Automatically maintained creation and update dates |

The server assigns `companyId` from the authenticated startup. A client cannot create a job on another startup's behalf by sending a different company ID.

`Open` and `Direct` describe visibility and the way a mentor is engaged. They do not describe whether a job is completed or closed. Work progress belongs to an accepted application.

### 5.3 Applications and offers

Source: [backend/models/Application.js](backend/models/Application.js).

| Field | Meaning |
| --- | --- |
| `jobId` | The associated job |
| `mentorId` | The participating mentor; indexed |
| `companyId` | The owning startup; indexed |
| `applicationType` | `mentorToCompany` or `companyToMentor` |
| `status` | `pending`, `accepted`, or `rejected` |
| `acceptedStatus` | `in progress`, `done`, or `rejected` |
| `message` | Optional message, maximum 2,000 characters |
| Timestamps | Creation and update dates |

A unique compound index on `(jobId, mentorId)` prevents duplicate records for the same pair, including simultaneous duplicate submissions. A frontend disabled button alone would not provide that guarantee.

An application and a job offer use the same collection. Their direction determines the sender and recipient. The server derives that direction from the authenticated role rather than trusting a submitted `applicationType`.

`acceptedStatus` defaults to `in progress` even while the application is pending. The backend blocks progress changes until acceptance, and the interface displays work controls only after acceptance. This is an implementation detail to consider when querying raw documents.

## 6. Distinct dashboard behavior

Source: [app/dashboard/DashboardApp.tsx](app/dashboard/DashboardApp.tsx).

Both roles use `/dashboard`. There are no separate `/dashboard/startup` and `/dashboard/mentor` routes in this implementation. The server-verified account selects the view.

### 6.1 Startup workspace

The startup sees Dashboard, Your Jobs, Mentors, Applications, and My Profile navigation. Its overview includes posted jobs, pending incoming mentor applications, mentors associated with accepted applications, and completed assignments.

The startup can create open or direct jobs, update their descriptions and skills, delete owned jobs, offer existing jobs to registered mentors, and respond to incoming mentor applications. It cannot accept its own outgoing offer on the mentor's behalf.

The mentor directory displays real registered accounts. Rankings use completed assignments at that startup. The previous fictional achieved-job counts and static statistics chart were removed from the active dashboard experience.

### 6.2 Mentor workspace

The mentor sees Dashboard, Open Jobs, My Applications, and My Profile navigation. Its overview includes open listings, incoming pending offers, accepted work in progress, and completed assignments.

The mentor can browse and filter open jobs, submit an application with an optional message, edit a pending outgoing message, respond to company offers, and update accepted work progress. Startup-only job management controls and the startup mentor-directory navigation are absent.

### 6.3 Shared interface behavior

Both workspaces have search, relevant filters, status indicators, actual empty states, success/error messages, profile editing, and logout. Initials replace fictional profile photographs. The layout supports desktop and mobile, including a mobile navigation drawer.

Forms use native dialog elements for job creation/editing and applications/offers. Explicit labels were added to the status and selection controls where browser testing identified ambiguity. Filter controls expose their selected state, and the navigation marks the active view.

Dialog creation, focus behavior supplied by the native dialog, Escape handling, focus outlines, and labeled controls improve accessibility. The completed tests do not constitute a full keyboard or screen-reader accessibility audit.

## 7. Business workflows and permissions

### 7.1 Mentor applies to an open job

1. A startup creates an `Open` job.
2. The job is saved and its ID is added to the startup's `jobsPosted` array.
3. A mentor submits the job ID and optional message.
4. The server verifies the job exists and is open.
5. The server assigns the current mentor, the job's startup, and `mentorToCompany` direction.
6. The startup can accept or reject the pending application.
7. Acceptance adds the job ID to the mentor's `acceptedJobs` and exposes work progress controls.

### 7.2 Startup offers a job to a mentor

1. The startup selects one of its jobs and a registered mentor.
2. The server verifies ownership of the job and the target account's mentor role.
3. It creates a pending `companyToMentor` record.
4. The mentor can accept or reject it.
5. Acceptance creates the mentor's accepted-job reference and makes the work trackable.

A startup can offer either an open job or a direct job. `Direct` is appropriate for work intended for selected mentors. A job must exist before an offer is sent; the offer dialog does not implicitly create another job.

### 7.3 Application lifecycle

```mermaid
stateDiagram-v2
    [*] --> Pending
    Pending --> Accepted: Recipient accepts
    Pending --> Rejected: Recipient rejects
    Pending --> Removed: Participant removes
    Rejected --> Removed: Participant removes
    Accepted --> WorkTracking
    state WorkTracking {
        [*] --> InProgress
        InProgress --> Done
        InProgress --> WorkRejected
        Done --> InProgress
        Done --> WorkRejected
        WorkRejected --> InProgress
        WorkRejected --> Done
    }
```

The accepted-work transitions shown above are currently all allowed. `done` is not an irreversible final state. Both participants can change accepted work to any of the three allowed values.

A sender can edit their own pending message. Only the recipient can accept or reject a pending record. Neither party can directly delete an accepted application through the application endpoint. Deleting its job or a related account can still remove that historical record.

### 7.4 Permission matrix

| Action | Startup | Mentor |
| --- | --- | --- |
| Read public profiles | Allowed while authenticated | Allowed while authenticated |
| Edit/delete a profile | Own account only | Own account only |
| Create a job | Allowed, owned by current startup | Denied |
| Update/delete a job | Own jobs only | Denied |
| Read open jobs | Own jobs through startup job endpoints | Allowed |
| Read direct jobs | Own jobs only | Requires a related application/offer |
| Submit a mentor application | Not this direction | Open jobs only |
| Send a company offer | Own job and a valid mentor | Denied |
| Read an application | Participating startup only | Participating mentor only |
| Accept/reject | Incoming mentor application | Incoming company offer |
| Edit pending message | If sender | If sender |
| Remove pending/rejected record | If participant | If participant |
| Update accepted work | If participant | If participant |

Direct-job access is currently based on the existence of a related application, regardless of its direction or response status. A rejected offer can therefore continue to grant access while its record exists. A prior applicant can also retain access after an open job becomes direct. Those are the implemented rules; stricter privacy would require a narrower query and explicit product agreement.

## 8. CRUD API and authentication changes

Sources: [workspace routes](backend/routes/workspaceRoutes.js), [workspace controller](backend/controllers/workspaceController.js), and [authentication middleware](backend/middleware/auth.js).

| Method | Endpoint | Behavior |
| --- | --- | --- |
| POST | `/api/auth/register` | Create a mentor/startup account |
| POST | `/api/auth/login` | Validate credentials and issue token/cookie |
| GET | `/api/auth/me` | Return the authenticated account |
| POST | `/api/auth/logout` | Clear the browser session cookie |
| GET | `/api/users` | List public profiles, optionally filtered by role |
| GET | `/api/users/:id` | Read a public profile or the owner's private profile fields |
| PATCH | `/api/users/:id` | Update allowlisted fields on the current account |
| DELETE | `/api/users/:id` | Delete own account after password confirmation |
| GET | `/api/jobs` | List jobs visible to the current role |
| POST | `/api/jobs` | Create a startup-owned job |
| GET | `/api/jobs/:id` | Read an authorized job |
| PATCH | `/api/jobs/:id` | Update an owned job |
| DELETE | `/api/jobs/:id` | Delete an owned job and related records |
| GET | `/api/applications` | List the current account's applications/offers |
| POST | `/api/applications` | Apply or send an offer according to the current role |
| GET | `/api/applications/:id` | Read a participant's application |
| PATCH | `/api/applications/:id` | Edit a message, respond, or update work progress |
| DELETE | `/api/applications/:id` | Remove an unaccepted participant record |

User creation remains on the existing registration endpoint. There is no administrative `POST /api/users` endpoint, no general account-management console, and no unrestricted editing of arbitrary users.

Authentication accepts either an explicit Bearer token or the session cookie. The explicit header takes precedence. This prevents a Postman cookie from accidentally selecting the wrong role when a request deliberately supplies another account's token.

The middleware verifies the token signature and subject, then looks up the current user. It uses the database role for permissions. The `me` handler now reuses that middleware. Existing password hashing, one-day JWT expiry, and cookie options were retained rather than implemented from scratch in this task.

Public directory/profile responses omit passwords, email, phone, address, and private relationship arrays. An account can read its own contact and reference fields. Account deletion additionally compares the supplied password against its stored hash.

## 9. Relationship maintenance and deletion

### 9.1 Normal writes

Creating a job performs two writes: insert the job, then add its ID to the startup's `jobsPosted`. Accepting an application updates the application, then adds the job to the mentor's `acceptedJobs`.

The implementation uses `$addToSet` for these arrays. Repeating the reference update does not append the same job ID multiple times. That protection applies to the array update; it does not make the entire multi-document operation atomic.

### 9.2 Removing records

Deleting a job removes its applications, pulls its ID out of user reference arrays, and deletes the job. Deleting a startup first removes its owned jobs and their related records, then removes the account. Deleting a mentor removes that mentor's applications and account while retaining the startups' jobs.

These rules prevent the ordinary tested deletion flows from leaving dangling references. They also remove history, including previously accepted or completed work. A production product may need archival and audit rules before permitting those deletions.

### 9.3 Concurrency protection and its limits

Application responses match both the ID and the previously read `status` when updating. If another request has already changed that status, the second write returns a conflict. Pending/rejected deletion similarly checks the observed status, reducing the risk of deleting a record that was just accepted.

This is partial concurrency protection. Two progress updates on an accepted application still match `status: accepted`; the later write can overwrite the earlier one. The same applies to simultaneous message edits that both remain pending. Job edits do not use version checks. Multi-document acceptance and deletion can still interleave.

## 10. Frontend data loading and error handling

Source: [app/lib/workspace.ts](app/lib/workspace.ts).

`loadWorkspace` requests jobs, applications, the opposite-role directory, and the current profile in parallel. It returns a single workspace object used by the active view. Records remain owned by the backend; React state holds the current display snapshot.

The mutation helper temporarily blocks overlapping writes from the current dashboard, sends the operation to the API, and reloads the workspace after success. A refresh therefore restores saved data rather than reinitializing a fictional dataset.

The helper distinguishes a failed write from a successful write followed by a failed reload. In the latter case, it reports that the change was saved and offers a refresh retry. This reduces accidental duplicate submissions when a user sees a refresh error after a successful save.

Initial requests are cancelled when the component unmounts. Session errors during the normal load/mutation paths send the user to login. Client navigation uses Next.js `useRouter`.

There are limits to this approach: every successful mutation reloads all four resources, `Promise.all` fails the entire load if any one resource fails, and there is no background subscription that synchronizes two open browsers. The browser tests refresh the other participant's page when checking changes made by the first participant.

## 11. Defects discovered and corrected during implementation

| Finding | Practical effect | Correction |
| --- | --- | --- |
| Same role-independent dashboard | Mentors saw startup-oriented actions and data | Added separate role-selected overview and navigation behavior |
| Prototype-only mutations | Work appeared saved but disappeared on reload | Added API operations and MongoDB persistence |
| Express error middleware had three parameters | Express did not recognize it as the intended error handler; failures could return HTML | Restored the four-argument signature and JSON handling |
| Cookie could override an explicit Bearer token | API clients switching accounts could act as the wrong role | Made Bearer authentication take precedence |
| Local duplicate-submit prevention was insufficient | Parallel requests could create duplicate applications | Added a database unique index and conflict response |
| Accepted work could race with application deletion | A stale operation could remove newly accepted work | Matched the observed status in deletion/update queries |
| Some selection controls had ambiguous labels | Browser tests could not identify the intended control reliably | Added explicit accessible labels |
| Old authentication test selected both avatar and account name | Test failed after the new initials avatar was added | Scoped the account-name selector |
| Mobile directory test matched two mentors with identical descriptions | Strict locator failure despite valid directory content | Scoped the assertion to the intended mentor's card |
| A direct load-helper call triggered a React lint rule | Lint did not accept that effect pattern | Moved state updates into the asynchronous result callback |

PDF parsing packages were unavailable in the environment, so the first five pages were read using temporary local extraction code. Some test launches also encountered restricted process/cache access before the supported test setup ran successfully. Those were development-environment issues, not evidence of failed final business workflows.

Temporary extraction/editing helper files were removed, and `.tmp/` was added to `.gitignore`. Diagnostic `mission3-failure-*.png` images from intermediate failed test runs may remain locally. Their existence does not override the successful final run. Screenshot artifacts are ignored by Git.

## 12. Postman walkthrough

Artifact: [backend/postman/mission3.postman_collection.json](backend/postman/mission3.postman_collection.json).

The collection contains six ordered folders:

1. Register two startups and two mentors.
2. Log in and demonstrate public/private profile reads and profile updates.
3. Create, list, read, and update open/direct jobs.
4. Demonstrate mentor applications, company offers, message editing, acceptance, progress, and references.
5. Delete a pending application/offer, then delete the jobs and verify cleanup.
6. Log in as each demo account and delete those accounts.

The first request generates a fresh `runId`, which is included in example emails and usernames. Response scripts capture account IDs, job IDs, application IDs, and tokens into collection variables. The default `baseUrl` is `http://127.0.0.1:3001`; the frontend origin can also forward these requests.

Running the full sequence creates and then removes its demo records. To inspect the intermediate data or log into the demo accounts, stop after folder 4. The collection's example password is test data, not the application's configured JWT secret or a real user's credential.

The backend integration test executes the collection's requests and pre-request/response scripts through a small test harness against isolated MongoDB. This verifies the actual sequence and variable substitutions. The Postman desktop interface itself was not automated or opened as part of that verification.

## 13. Verification results and boundaries

The following are the final results recorded during the implementation on 16 October 2026. They were not rerun solely to create this Markdown report, because this request changes documentation only.

| Check | Recorded result | Evidence |
| --- | --- | --- |
| Production build | Passed, including TypeScript checks | Root `npm run build` |
| Lint | Passed, with no remaining reported warnings/errors in the final run | Root `npm run lint` |
| Backend tests | 24 passed, 0 failed | `backend` → `npm test` |
| Browser authentication | Desktop and mobile passed | [TestResults/auth-smoke.mjs](TestResults/auth-smoke.mjs) |
| Browser business workflows | Desktop and mobile passed | [TestResults/workspace-smoke.mjs](TestResults/workspace-smoke.mjs) |
| Postman sequence | Passed through the backend test harness | Final test in [backend/test/workspace.test.js](backend/test/workspace.test.js) |

### 13.1 Backend coverage

The 24 backend tests comprise 8 authentication tests and 16 workspace tests. They exercise real temporary MongoDB processes. Coverage includes password hashing, duplicate account rejection, invalid input, both roles, signed tokens, cookie behavior, expired/invalid tokens, logout, and malformed JSON.

Workspace coverage includes profile privacy and updates, startup-only job creation, ownership enforcement, open/direct visibility, CRUD validation, derived application relationships, duplicate prevention, recipient-only responses, accepted-job references, progress rules, message editing, deletion cleanup, password-confirmed account deletion, Bearer/cookie precedence, and the Postman walkthrough.

### 13.2 Browser coverage

Authentication checks use a desktop startup flow at 1440 × 1024 and a mobile mentor flow at 390 × 844. The workspace suite then exercises both roles at 1440 × 1000 and 390 × 844.

The workspace checks verify actual interface actions followed by database or reload assertions: job creation/editing, mentor application submission, pending-message changes, startup acceptance, saved completed work, a direct offer accepted by a mentor, profile persistence, and deletion of an accepted job with related-record cleanup. Captured screens are checked for horizontal overflow, and the suite checks for unhandled page errors.

Representative artifacts, when generated locally:

- [Startup desktop](TestResults/mission3-startup-desktop.png)
- [Mentor desktop](TestResults/mission3-mentor-desktop.png)
- [Mentor mobile](TestResults/mission3-mentor-mobile.png)
- [Applications mobile](TestResults/mission3-applications-mobile.png)
- [Assigned work desktop](TestResults/mission3-assigned-work-desktop.png)
- [Mentor directory mobile](TestResults/mission3-mentors-mobile.png)

### 13.3 What was not established

The recorded checks do not establish load capacity, fault recovery, transaction correctness during process failure, comprehensive race-condition safety, cross-browser compatibility, full accessibility conformance, backup restoration, or a production penetration-test result. The browser uses Microsoft Edge through Playwright. The tests do not generate a numerical statement-coverage report.

The application build succeeded, and the local backend reported it was ready after startup. No public deployment, Git commit, GitHub repository creation, or production migration was performed in this task. A successful local startup does not guarantee that those processes remain running later.

## 14. File-by-file change inventory

| File | Work performed and reason |
| --- | --- |
| [app/dashboard/DashboardApp.tsx](app/dashboard/DashboardApp.tsx) | Replaced the shared prototype with persistent role-specific views, forms, metrics, messages, and navigation |
| `app/dashboard/data.ts` | Removed the unused fictional dashboard dataset |
| [app/lib/workspace.ts](app/lib/workspace.ts) | Added frontend record types, API requests, workspace loading, and shared display helpers |
| [app/globals.css](app/globals.css) | Added responsive workspace, card, metric, dialog, form, status, and accessibility styles |
| [next.config.ts](next.config.ts) | Expanded backend forwarding from authentication endpoints to all `/api/*` endpoints |
| [backend/models/User.js](backend/models/User.js) | Extended the existing combined user model with Mission 3 fields and references |
| [backend/models/Job.js](backend/models/Job.js) | Added the owned open/direct job model |
| [backend/models/Application.js](backend/models/Application.js) | Added linked applications/offers, allowed statuses, and duplicate protection |
| [backend/middleware/auth.js](backend/middleware/auth.js) | Added reusable authentication and startup authorization middleware |
| [backend/controllers/workspaceController.js](backend/controllers/workspaceController.js) | Added CRUD, relationship maintenance, permission checks, responses, and progress rules |
| [backend/controllers/authController.js](backend/controllers/authController.js) | Accepted new role-specific profile data and reused shared authentication for `me` |
| [backend/routes/workspaceRoutes.js](backend/routes/workspaceRoutes.js) | Registered the protected workspace endpoints |
| [backend/app.js](backend/app.js) | Mounted workspace routes, applied API cache policy, and corrected error handling |
| [backend/server.js](backend/server.js) | Initialized the user, job, and application models before accepting requests |
| [backend/package.json](backend/package.json) | Expanded the test command to include the new backend test file |
| [backend/test/workspace.test.js](backend/test/workspace.test.js) | Added workflow, permission, integrity, and Postman sequence tests |
| [TestResults/auth-smoke.mjs](TestResults/auth-smoke.mjs) | Updated role assertions and connected the workspace browser suite |
| [TestResults/workspace-smoke.mjs](TestResults/workspace-smoke.mjs) | Added desktop/mobile workflows against a real temporary database |
| [package.json](package.json) | Added a workspace-only test command |
| [backend/postman/mission3.postman_collection.json](backend/postman/mission3.postman_collection.json) | Added repeatable example requests, variable capture, and cleanup |
| [.gitignore](.gitignore) | Excluded temporary implementation helpers |
| [README.md](README.md) | Updated setup, Mission 3 explanation, APIs, Postman instructions, and test usage |
| [WORK_LOG_AND_TECHNICAL_REVIEW.md](WORK_LOG_AND_TECHNICAL_REVIEW.md) | Added this detailed implementation record and engineering assessment |

The existing public pages, branding assets, password hashing approach, registration flow, and login interface were not rebuilt as part of this scope. The protected dashboard server page was inspected and retained as the entry point.

## 15. Senior engineering assessment: priorities for further work

The following are review findings and recommendations, not features already implemented by this documentation request. Priority reflects impact on the program's correctness and maintainability, rather than the amount of code required.

### 15.1 High priority: make related writes consistent under failure

**Observation:** Creating, accepting, and deleting records updates several documents through separate writes. MongoDB does not automatically roll back earlier writes when a later operation fails.

**Example:** A job can be inserted successfully while the subsequent update to `jobsPosted` fails. An application can become accepted while its mentor reference update fails. Deletion can remove applications and then fail before removing the job.

**Recommendation:** Define the records that must change together, use transactions on a suitable replica-set deployment, and add failure-injection tests. Alternatively, reduce duplicated state or explicitly design reconciliation and retry behavior. Merely catching the error does not restore the intended relationships.

**Acceptance evidence:** Tests force a failure at each write boundary and prove that the operation either completes consistently or leaves a detectable, repairable state.

### 15.2 High priority: agree on assignment and privacy lifecycle rules

**Observation:** Several rules are currently permissive or implicit. A job can have accepted applications from several mentors. Accepted work can move from `done` back to `in progress`, and either party can mark it rejected. Rejected application records can continue granting direct-job visibility. Deleting a job removes completed history.

**Recommendation:** Decide whether jobs are single-mentor or collaborative; who can confirm completion; whether completion is reversible; when access expires; and which events must be retained. Encode those decisions as a transition table and test each allowed and denied transition.

The duplicate index also means a rejected mentor/job pair cannot submit another application or switch direction while that record remains. This is defensible, but retry/reapplication policy should be a product decision.

**Acceptance evidence:** Behavior is specified for rejection, withdrawal, reopening, completion approval, privacy after rejection, and deletion of historical work.

### 15.3 High priority before public exposure: add authentication abuse controls

**Observation:** Signature verification, password hashing, HttpOnly cookies, role checks, and ownership checks are present. Login and registration do not currently have request throttling or a complete account recovery/verification lifecycle. Logout clears the cookie but does not revoke a separately retained Bearer token before its expiry.

**Recommendation:** Add login/registration throttling, monitored abuse signals, verified account recovery, and an intentional session invalidation strategy. Review cookie and cross-site request protections in the actual deployment topology. `SameSite=Lax` is a useful defense, but should not substitute for reviewing the real origins and request paths.

**Acceptance evidence:** Tests exercise throttling and session invalidation, and deployment tests confirm the intended cookie behavior over HTTPS.

### 15.4 Medium priority: tighten concurrent edits and retries

**Observation:** Matching application status protects certain response races. It does not prevent lost updates when progress remains under `status: accepted`, or when two editors change a message/job. The browser's mutation lock affects only that mounted browser instance.

**Recommendation:** Use a version or update timestamp in relevant write conditions, return explicit conflicts, and introduce idempotency where retries can otherwise duplicate job creation. Coordinate related deletion and acceptance rules with the consistency strategy.

**Acceptance evidence:** Parallel-client tests prove that stale changes are rejected or deliberately merged, rather than silently overwriting newer work.

### 15.5 Medium priority: paginate and move growing queries to the server

**Observation:** List endpoints return all matching records. Search/filter/sort mostly happens in the browser. Each successful mutation reloads the full workspace. The user arrays can grow indefinitely, and deletion currently runs a reference-pull update against all users.

**Recommendation:** Add bounded queries and pagination, define sorting contracts, and introduce query indexes based on actual usage. Scope reference cleanup to affected users. Move expensive counts and rankings to deliberate aggregation queries when needed. Consider whether reference arrays should remain stored or be derived from authoritative job/application records.

**Acceptance evidence:** Representative datasets demonstrate bounded response sizes and acceptable query behavior. Performance targets should be measured before choosing infrastructure or adding caches.

### 15.6 Medium priority: correct metric names and definitions

**Observation:** `Active mentors` counts distinct mentors across all accepted applications, including completed or work-rejected assignments. `Completed jobs` counts completed application records, which can exceed the number of distinct jobs. `Open opportunities` includes open listings the mentor may already have applied to.

**Recommendation:** Define the intended units and adjust the query or label. Possible accurate labels are `Mentors engaged`, `Completed assignments`, and `Open listings`. If activity means current work, count only accepted applications with `acceptedStatus: in progress`.

**Acceptance evidence:** Fixtures with one job and multiple mentors prove the metric definitions and prevent accidental double-counting. Business terminology should make those counts understandable to the user.

### 15.7 Medium priority: improve frontend maintainability and data contracts

**Observation:** The dashboard has distinct functions, but many views, forms, and state concerns remain in one large file with dense JSX. API results are cast to TypeScript types without runtime response validation. Public profiles expose `id`, while populated Mongoose records mainly expose `_id`; the `Person` type currently accommodates that inconsistently.

**Recommendation:** Split stable views and forms into focused files, format JSX consistently, standardize API identifiers, and validate important request/response contracts. Add a service layer only where it clarifies reusable business operations or transaction boundaries; adding layers without a reason would make this project harder to learn.

**Acceptance evidence:** A change to an application rule has a clear implementation location, and malformed or changed API responses fail predictably rather than reaching arbitrary rendering code.

### 15.8 Medium priority: make loading and forms more resilient

**Observation:** `Promise.all` makes directory availability a prerequisite for displaying the rest of the workspace. The initial effect supplies an abort controller, which replaces the helper's default 15-second timeout rather than combining with it. The global search is disabled in My Profile. View selection is local state and resets on a full refresh. Account deletion uses a separate request path without the dashboard's mutation lock.

**Recommendation:** Load essential and optional resources independently, combine cancellation with a timeout, hide controls that do not apply, and give destructive forms their own pending state. Put selected views and relevant filters into the URL if refresh persistence and direct links are expected. Consider a manual refresh control before adding real-time infrastructure.

**Acceptance evidence:** A failed directory request does not hide already available assignments; a hung initial request produces a usable timeout state; repeated deletion clicks are prevented; and view persistence matches the agreed UX.

### 15.9 Medium priority: preserve operational evidence and history

**Observation:** Errors are logged mainly by error name. There are no structured request IDs, durable business audit events, health/readiness endpoints, or demonstrated backup recovery. Hard deletion removes useful history.

**Recommendation:** Record structured operational errors and business events, define health checks, and test backup restoration. Decide which historical records should be archived before implementing broad account/job deletion in a real product. Audit records should capture actor, action, entity, and time without copying passwords or tokens.

**Acceptance evidence:** An operator can trace a failed request, explain who changed a work status, and recover data through a tested procedure.

### 15.10 Delivery hygiene and scope boundaries

**Observation:** Root dependencies use `latest`, although the lockfile records the installed versions. No repository history was available. Some older prototype-oriented smoke-test code remains outside the current main test path. The current setup is designed around a locally reachable backend bound to `127.0.0.1`.

**Recommendation:** Establish source control, use reproducible locked installs, review framework upgrades deliberately, and update or retire obsolete test entry points. Document how the backend binds and is reached in the selected hosting environment. These improvements do not require moving to microservices.

Email invitations, logo uploads, contact-message delivery, password reset implementation, administration, deployment automation, and broader requirements from later PDF pages were not added by the completed Mission 3 work.

## 16. Practical verification instructions

For normal use, run MongoDB, start the backend from `backend`, and start Next.js from the project root. See [README.md](README.md) for environment configuration. Do not copy actual database credentials or JWT secrets into this report.

To run backend integration tests from `backend`:

```powershell
npm test
```

To run static checks from the project root:

```powershell
npm run build
npm run lint
```

For browser tests, leave Next.js running on port 3000 and stop the normal backend so port 3001 is free. The suite starts its own temporary backend/database:

```powershell
npm test
```

For only the workspace browser scenarios:

```powershell
npm run test:workspace
```

These browser tests require Microsoft Edge. The initial temporary MongoDB setup may need to download its test binary. The normal backend can be restarted after the suite exits. The separate `--live` authentication path uses the configured database and intentionally retains its documented test account; it should not be confused with the isolated suites described above.

## 17. Work log and future entries

| Entry | Work | Recorded result |
| --- | --- | --- |
| 2026-10-16 / implementation | Inspected the existing application and local Next.js guidance; extracted the first five PDF pages | Identified the shared-dashboard problem and mapped the required collections/CRUD |
| 2026-10-16 / backend | Added models, middleware, routes, CRUD rules, references, and error-handler correction | Final backend suite: 24 passing tests |
| 2026-10-16 / frontend | Implemented the two workspaces and real API-backed workflows; removed the sample dashboard data | Final desktop and mobile business workflows passed |
| 2026-10-16 / delivery | Added the Postman walkthrough, updated README and test commands, verified build/lint, and started the local services | Build and lint passed; backend startup reported ready |
| 2026-10-16 / documentation | Reviewed current source again and created this report at the user's request | Detailed implementation explanation, verification boundaries, and prioritized technical findings |
| 2026-10-16 / local application run | Started the Express backend with `npm run dev` from `backend`; confirmed the existing frontend on port 3000 was serving the app | Backend reported ready on port 3001; `/` and `/login` returned HTTP 200; `/api/auth/me` returned the expected HTTP 401 with `Please log in.` for an unauthenticated request |
| 2026-10-16 / dashboard alignment | Compared the workspace with `Dashboard@2x.png`; corrected sidebar, icon, button, field, status-control, and responsive alignment | Inspected 22 screens across four viewport widths; no horizontal overflow; production build and lint passed |
| 2026-10-16 / simplification | Removed obsolete dashboard CSS, separated shared controls/forms, consolidated editor state and mutations, and centralized API record loading | Backend and desktop/mobile browser regressions passed; details and final static checks recorded in Section 19 |

Future entries should record the request, changed files, resulting behavior, validation performed, and remaining issues. When a recommendation in this report is implemented, its status should be updated with evidence. A plan or suggestion should remain identified as proposed until the corresponding change and verification have actually occurred.

## 18. Dashboard alignment correction

**Request:** Correct misaligned labels and buttons using the supplied local `Dashboard@2x.png` reference.

The reference establishes consistent sidebar label columns, centered circular controls, aligned section headings, and an orderly right-hand status column. The correction applies those alignment principles to the persistent workspaces implemented above. The role-specific navigation, saved data, and business workflows remain in use; the old fictional chart and mentor records were not reintroduced.

### 18.1 Causes identified

The sidebar toggle combined `content-box` sizing with browser-default horizontal button padding. Browser measurements showed a 60 × 50 pixel outer box, producing an oval instead of a circle. Its center also sat below the brand center. Logout used a different left margin from the navigation buttons, placing its label in a different text column.

Several controls used Unicode characters as icons. Their font-dependent baselines and widths made visual centering inconsistent. Heading actions were vertically centered against the entire title-and-description block, rather than positioned beside the title. Older mobile CSS hid the account section and could keep navigation labels hidden after a collapsed desktop sidebar was resized to a mobile viewport.

Assigned-work rows used flexible content without a fixed status-control column. Long job names therefore competed with the dropdowns for space. Metric labels, form controls, card actions, and dialog close buttons also lacked a common set of heights and line-height rules.

### 18.2 Changes made

| Area | Correction | Reason |
| --- | --- | --- |
| Sidebar toggle | Explicit 46 × 46 pixel border-box dimensions, zero padding, centered SVG chevron | Prevent browser padding from changing the shape and align its center with the brand |
| Navigation and Logout | Consistent horizontal padding, icon dimensions, text gaps, and button heights | Keep icons and labels on the same columns |
| Icons | Replaced the collapse, mobile menu, logout, and job-creation character icons with SVG | Remove dependence on character baselines and font glyph metrics |
| Typography | Scoped an explicit Arial/Helvetica/sans-serif stack and line height to the workspace and dialogs | Make control and label metrics consistent without adding a font download |
| Heading actions | Positioned actions alongside the title on wider screens; stack them below the description on small screens | Align the action while retaining usable space when text wraps |
| Buttons and dropdowns | Explicit line heights, centered content, and shared minimum control heights | Keep labels centered and adjacent actions aligned |
| Metric cards | Reserved the same label height | Keep metric values aligned when a label needs two lines |
| Assigned jobs | Grid rows with a fixed dropdown column and wrapping text column | Preserve the right-hand control alignment for different title lengths |
| Job cards | Minimum useful card width, aligned application links and footers, predictable mobile button wrapping | Prevent cramped or uneven action rows |
| Forms and dialogs | Consistent label gaps, field dimensions, and close-button alignment with the title | Correct spacing and header alignment across desktop and mobile |
| Mobile account area | Keep the avatar and role badge visible while hiding only the long account name | Maintain account context without squeezing the search field |
| Collapsed-to-mobile navigation | Restore labels and normal navigation alignment at the mobile breakpoint | Avoid retaining icon-only desktop styling in the mobile drawer |

The lasting application changes are in [app/dashboard/DashboardApp.tsx](app/dashboard/DashboardApp.tsx) and [app/globals.css](app/globals.css). The toggle now exposes its expanded state, and icon-only navigation controls retain accessible names.

### 18.3 Validation and evidence

A temporary browser inspection used the documented local startup test account and browser-only response fixtures with long job titles, multiple statuses, unequal descriptions, and mentor names. It did not create or edit business records in the configured database. The fixtures were restricted to the inspection browser and were never added to the application data source.

The inspection covered the overview, jobs, applications, profile, and job dialog at widths of 1440, 1024, 768, and 390 pixels. It also inspected the collapsed sidebar at the two desktop widths, for 22 captured screens. The final capture waited for sidebar transitions before measuring and photographing the layout. No horizontal document overflow was reported at those sizes.

The corrected sidebar toggle measured 46 × 46 pixels. The navigation buttons and Logout used the same left edge, and the wide-screen toggle center matched the brand center. Screenshots were visually checked for title/action placement, field/close-button alignment, long-label wrapping, and consistent work-status positioning.

Representative comparison artifacts:

- [Dashboard before, desktop](TestResults/alignment-before-dashboard-1440.png)
- [Dashboard after, desktop](TestResults/alignment-after-dashboard-1440.png)
- [Dashboard after, mobile](TestResults/alignment-after-dashboard-390.png)
- [Jobs after, tablet-sized desktop](TestResults/alignment-after-jobs-1024.png)
- [Applications after, tablet](TestResults/alignment-after-applications-768.png)
- [Job dialog after, mobile](TestResults/alignment-after-job-form-390.png)

`npm run build` and `npm run lint` both passed after these changes. The backend integration and full business-workflow suites were not rerun for this visual correction. Earlier passing results remain the historical results in Section 13, rather than being presented as new executions.

Temporary inspection code, its temporary smoke-script entry point, and generated measurement JSON were removed after validation. The screenshots remain local ignored artifacts. This correction has not been assessed against every browser, display scale, or translated label length; its evidence is the stated viewport inspection and static checks.

## 19. Code simplification

**Request:** Simplify the code as much as practical while retaining the required program behavior.

The refactor focused on removing unused code and giving repeated behavior one implementation. It did not remove role checks, input validation, persistence, duplicate protection, conflict checks, password confirmation, or existing tests to make the project appear smaller. No runtime dependency was added.

### 19.1 Stylesheet cleanup

The stylesheet still contained rules for the replaced prototype: fictional mentor rankings, static statistics charts, old mentor-detail layouts, prototype job grids, invitation dialogs, and related responsive variations. Application class usage was checked before removing 252 unused selectors. Dynamically generated role and status classes were retained.

The active dashboard rules now live in [app/dashboard/dashboard.css](app/dashboard/dashboard.css), imported by the dashboard page. [app/globals.css](app/globals.css) retains the shared public-page styles. Dashboard field styling was renamed from the legacy `offer-job-field` class to `workspace-field`, matching its actual use across several forms. An unused floating-label rule and redundant declarations were also removed.

Before this request, the stylesheet contained 87,964 bytes. The two resulting stylesheets contain 63,127 bytes combined: 24,837 fewer bytes, approximately 28% less stylesheet source. This is a source-size comparison, not a claim about compressed network transfer, rendering performance, or every application's unused CSS.

### 19.2 Shared dashboard components and forms

| File | Responsibility after the refactor |
| --- | --- |
| [DashboardApp.tsx](app/dashboard/DashboardApp.tsx) | Workspace state, role-specific content, lists, filtering, and view selection |
| [components.tsx](app/dashboard/components.tsx) | Reusable headings, fields, filters, avatars, status labels, skill tags, metrics, work-status selector, icons, and modal shell |
| [forms.tsx](app/dashboard/forms.tsx) | Profile editing/deletion and job/application/offer forms |
| [workspace.ts](app/lib/workspace.ts) | API requests, workspace loading, and domain record types |

The startup and mentor overviews now share their structural layout. Their titles, navigation, metrics, available actions, and secondary panels still differ by role. Accepted and completed applications are calculated once in that overview and reused.

Fourteen repeated field wrappers were replaced with a shared `Field` component. The two filter groups and work-progress selectors also share implementations. Skill-tag markup and section-heading markup no longer have separate copies in each view. Common view props describe the repeated data/user/search/busy/mutation inputs in one place.

One discriminated `Editor` state replaces separate job-form and application-form states. Its `type` identifies which form is open, so both cannot be opened at once. Opening an editor clears the previous mutation error. Creating and editing a job still use the same job form; applying and offering still use the appropriate role-dependent application form.

Job selection previously had separate apply and offer callbacks that performed the same state update. One callback now opens the editor, which decides its role-specific content from the authenticated account.

The source was formatted into readable blocks. Some files therefore have more lines than their earlier compressed versions. Fewer physical lines would not be a useful goal if it made conditionals, error paths, and JSX harder to review.

### 19.3 Simpler mutation and loading behavior

The dashboard mutation function now returns a success boolean. It handles request errors centrally, and modal forms close only when it returns `true`. Empty catch handlers on individual action buttons and duplicate save-error state in the modal forms were removed. The shared error is also displayed inside the active form, so a failure remains visible while the dialog is open.

The mutation lock still prevents overlapping writes in the current dashboard. The distinction between a failed write and a saved write followed by a failed refresh is retained. A successful write is not treated as a reason to resubmit merely because its subsequent reload failed.

The refresh function no longer uses an unnecessary memoization hook. Workspace responses are destructured directly into the returned data object. Profile form submission reads its actual form fields rather than manually rebuilding each string field; mentor skills still receive the required comma-separated-to-array conversion. Server-side allowlists remain authoritative.

### 19.4 Shared backend record loading

[backend/middleware/loadRecord.js](backend/middleware/loadRecord.js) supplies one small Express parameter loader. The workspace router registers it for user, job, and application IDs. Controllers receive the resulting `req.profile`, `req.job`, or `req.application` and focus on permissions and business rules.

This removes repeated ID-format checks, lookups, and not-found branches. Route methods are grouped by resource using `router.route(...)`; the HTTP URLs and supported methods remain the same. The parameter names inside the router are now specific to each resource.

Record validation now occurs before the corresponding controller. Malformed IDs produce a 400 response and missing records produce a 404 response at that common boundary; some invalid requests that previously reached an ownership check first can consequently receive a different error status. Valid workflows and ownership restrictions were preserved and regression tested.

Application population now accepts either a query or a loaded document. Reads, creation, and updates reuse that helper without unnecessarily fetching the newly available application again. The unique index, status-matching writes, and accepted-job reference updates remain in place. A nested conditional selecting the offer's mentor was also made explicit.

### 19.5 Verification

The backend suite passed all 24 tests after the refactor. Desktop and mobile browser authentication and workspace workflows also passed, covering both roles, job CRUD, applications, message edits, acceptance, saved work progress, direct offers, profile changes, and deletion cleanup. Generated dashboard and dialog screenshots were inspected to check that the alignment corrections remained visible.

The normal API occupied port 3001, and stopping that process was denied by the local environment. Browser checks therefore used a temporary copy of the frontend on port 3100 and isolated test APIs/databases on port 3101. The existing browser scripts gained optional `TEST_APP_URL` and `TEST_API_PORT` settings; their default addresses remain unchanged. Temporary frontend tooling was used only for verification and was removed afterward.

The build and lint checks passed during the refactor, and final static checks were run after cleanup. A missing type import found by the initial build was corrected. No production account migration or deployment was performed.

### 19.6 Professional assessment

The useful simplifications are removal of dead styles, fewer independent implementations of the same control, fewer independent modal states, one place for mutation failures, and one place for record loading. The project remains a direct React/Express/Mongoose application. A generic form framework, global state library, repository layer, or new runtime package was not introduced.

The consistency, lifecycle, pagination, audit-history, and production-operating concerns identified in Section 15 still apply. Refactoring makes those future changes easier to locate; it does not establish that those concerns have been solved. The current file organization in this section supersedes the historical single-dashboard-file description in the earlier implementation inventory.
