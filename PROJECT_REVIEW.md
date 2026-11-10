# Project review — 2026-11-10

Reviewed the frontend pages and forms, dashboard workflows, API routes/controllers/middleware, Mongoose schemas, startup/configuration, seed code, and existing tests. Existing uncommitted seed work was preserved.

## Registration and startup fixes

- **High: backend configuration depended on the working directory.** `node backend/server.js` from the root exited with missing-configuration guidance even though `backend/.env` existed. Starting from `backend` connected successfully. Added `backend/config.js` to resolve the environment file relative to the backend itself, before the app imports execute.
- **High: starting the frontend does not start the API.** Root `npm run dev` only runs Next.js; its API proxy requires a separately running backend. Added `dev:api`, `start:api`, and `test:api` root commands and explicit startup instructions. This is a plausible cause of the reported registration failure; the original failed request/log was not available to establish its exact cause.
- **Medium: database outages had no readiness endpoint or early rejection.** Added `/api/health` and HTTP 503 responses while Mongoose is disconnected, avoiding buffering new requests during known outages. This does not eliminate failures if connectivity drops during a request.
- **Medium: optional registration fields accepted Mongoose coercion.** Added explicit string/array checks and mentor-email validation; malformed profiles return 400 without creating users. Added regression coverage.
- Added a readable error for non-JSON authentication responses and a safe startup message when the API port is occupied.

## Remaining findings

1. **High — dependency security warning:** the installed Next.js 16.4.0 reports a known vulnerability during both build and development startup. The initial build stopped; the retry passed with the warning still present. A passing build does not resolve this warning. Update to a patched release and rerun the checks before deployment. This review did not establish the advisory identity or its exploit conditions.
2. **Medium — false contact confirmation:** `app/contact/ContactForm.tsx` resets the form and says the message was sent without making a request. Users lose the entered message. Connect a delivery/storage endpoint, or disable submission and state that contact submission is unavailable.
3. **Medium — registration controls imply missing capabilities:** `app/register/RegisterFlow.tsx` only stores the selected logo filename in component state; no image is uploaded or persisted. `mentorEmail` is stored, but no email invitation is sent. Implement these features or clearly label/remove the controls until supported.
4. **Medium — no authentication throttling:** registration/login endpoints have no rate limiter. Public deployment needs limits at the API or trusted reverse proxy to reduce password guessing and expensive bcrypt request abuse.
5. **Medium — multi-record changes are not atomic:** job/application creation, acceptance, and account/job deletion use separate database writes. Failures or concurrent deletion can leave inconsistent reference arrays or orphan records. The README acknowledges this limitation. Use transactions on a replica set plus concurrent-operation tests before relying on these flows in production.
6. **Low — unfinished links and recovery:** registration links to `#terms` without a corresponding policy section; several social links target page anchors; password recovery only shows a support message. These are unfinished features rather than backend implementations.
7. **Low — unbounded lists:** users/jobs/applications endpoints load every matching record. Add pagination as the dataset grows.

## Verification

- Backend suite: all 26 tests passed against isolated MongoDB databases, including new malformed-profile and database-outage regressions. The root-command run stalled during a separate binary download; rerunning `npm test` from `backend` used the existing cache and completed.
- Production build and ESLint passed after fixes (Next.js security warning remains).
- Full desktop and mobile browser suites passed: registration, persisted users, invalid login, sessions, logout, role-specific dashboards, job CRUD, applications, offers, profile changes, and deletion cleanup.
- After the fix, `node backend/server.js` launched successfully from the project root. Both `http://127.0.0.1:3001/api/health` and the frontend proxy at `http://127.0.0.1:3000/api/health` returned HTTP 200 with `status: ready`.

The configured database accepted a connection during startup. Docker Desktop was not running, but that did not prevent this configured connection. No seed operation or account changes were performed against the configured database during the review; browser and regression tests use disposable databases.

## Local startup

From the project root, keep these running in separate terminals:

```powershell
npm run dev:api
npm run dev
```

Open `http://localhost:3000/register`. Check `http://127.0.0.1:3001/api/health` for HTTP 200 before testing registration. MongoDB must remain available at the URI configured in `backend/.env`.
