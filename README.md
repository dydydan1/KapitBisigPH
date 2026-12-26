# Kapit-Bisig PH

Community assistance and volunteer coordination platform for the Philippines.
The MVP covers one pilot community and a non-emergency journey:
request, offer, match, acceptance, coordination, handover, confirmation.

The product plan is `docs/KAPIT_BISIG_SYSTEM_PLAN.md`. It is the source of truth
for scope. Do not overwrite it.

## Status: Phase 8 (coordinator pages, local only)

- Phase 1: runnable frontend shell and a backend with a health endpoint.
- Phase 2: landing page and request and offer discovery pages.
- Phase 3: a local MySQL database, plain SQL migrations, a read-only API for
  communities, categories, requests and offers, and discovery pages that read from it.
- Phase 4: invitation-only accounts and sign-in.
- Phase 5: members post, edit and withdraw requests and offers; coordinators review them.
- Phase 6: members offer help on requests; accepted offers are tracked to a handover that
  both people confirm.
- Phase 7: in-app notifications for offers, decisions, handover steps and submissions to review.
- Phase 8: coordinator dashboard, read-only member directory, invitation search and community page.
- Pilot testing: fixes for ended sessions and removed members, dark mode, and a new Account page.
- Profile photos, shown only inside your community. Needs `npm run db:migrate` and `backend/grants/profile_photos_grants.sql`.
  Recent activity comes from record timestamps and is not an audit log. No new migration or grant.

Everything runs on a local MySQL only (`kapitbisigph_dev` for development,
`kapitbisigph_test` for automated tests). Nothing here connects to, migrates or
deploys to the production database.

Local MySQL was verified as 9.7.0 (InnoDB, REPEATABLE-READ, utf8mb4 with
utf8mb4_0900_ai_ci). The Railway production database is not verified, so the
migrations carry no promise about it.

Listings are public only after a coordinator approves them (`review_state` is
`approved`) and are not withdrawn. Editing an approved listing hides it until it is approved
again. Coordinators review only their own community, never their own submission, and cannot
take down a listing once approved.

A member offers help by attaching one of their approved offers to an approved request in the
same community. The request's owner accepts or declines. A request and an offer each have
at most one active arrangement, and neither can be edited or withdrawn during it. Either
person can cancel before completion. No contact details are shared.

Notifications are in-app only, with fixed wording and no names or titles. They are written
after the action is saved; a failure is logged and the API recreates missing ones from the
last 24 hours at start-up and hourly.

Not built yet: messaging, contact methods and
consent, notifications, matching, geofencing, payments, and AI features.

## Layout

```
backend/    Express + TypeScript API
  src/config        environment loading and validation
  src/db            database connection (the API's read-only connection)
  src/routes        route registration (one router per feature module)
  src/controllers   HTTP handling
  src/services      business logic and response shapes
  src/models        data access (SQL), including the single approval rule
  src/middleware    request logging, rate limiting, 404, centralized error handling
  src/utils         shared helpers (HttpError, validation)
  migrations/       plain SQL files, one statement each
  scripts/          owner-run: migration runner, development seed, safety checks
  test/             automated tests (test/db needs the local test database)
frontend/   React + TypeScript + Tailwind CSS app (Vite)
  src/components    reusable UI pieces
  src/layouts       shared page frame
  src/pages         route pages
  src/hooks         React hooks
  src/services      API client and API calls
  src/types         shared TypeScript types
  src/routes        route table
docs/       product plan
```

## Requirements

Node.js 20 or newer and npm.

## Run locally

Use two terminals.

```
cd backend
npm install
cp .env.example .env
npm run dev
```

```
cd frontend
npm install
npm run dev
```

- API: http://localhost:4000/api/v1/health
- App: http://localhost:5173 (forwards `/api` requests to the backend)

## Commands

Run these inside `backend/` or `frontend/`.

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Type-check and build |
| `npm run typecheck` | Type-check only |
| `npm run lint` | Run ESLint |
| `npm test` | Run automated tests |
| `npm start` (backend) | Run the built API from `dist/` |
| `npm run db:migrate` (backend) | Apply the SQL files in `migrations/` to the local development database |
| `npm run db:seed` (backend) | Load invented sample listings into the local development database |

## Local database setup (Windows, owner steps)

Run these yourself in MySQL's command-line client, signed in with your own
administrative account. Choose your own passwords and keep them only in
`backend/.env`. Never commit them or paste them anywhere. The names below are
suggestions. `CHANGE_ME` is a placeholder.

1. Create the two empty databases and the three accounts:

```sql
CREATE DATABASE kapitbisigph_dev CHARACTER SET utf8mb4;
CREATE DATABASE kapitbisigph_test CHARACTER SET utf8mb4;
CREATE USER 'kb_api'@'localhost' IDENTIFIED BY 'CHANGE_ME';
CREATE USER 'kb_migrate'@'localhost' IDENTIFIED BY 'CHANGE_ME';
CREATE USER 'kb_test'@'localhost' IDENTIFIED BY 'CHANGE_ME';
GRANT ALL PRIVILEGES ON kapitbisigph_dev.* TO 'kb_migrate'@'localhost';
GRANT ALL PRIVILEGES ON kapitbisigph_test.* TO 'kb_test'@'localhost';
```

2. Copy `backend/.env.example` to `backend/.env` and fill in the three connection
   strings (`DATABASE_URL` for `kb_api`, `MIGRATION_DATABASE_URL` for `kb_migrate`,
   `TEST_DATABASE_URL` for `kb_test`). Percent-encode special characters in a password.
3. Create the tables, then load the sample data (in `backend/`):
   `npm run db:migrate` then `npm run db:seed`.
4. Now that the tables exist, give the API account read-only access to the four core
   tables. It gets nothing on the bookkeeping table `schema_migrations`:

```sql
GRANT SELECT ON kapitbisigph_dev.communities TO 'kb_api'@'localhost';
GRANT SELECT ON kapitbisigph_dev.categories TO 'kb_api'@'localhost';
GRANT SELECT ON kapitbisigph_dev.assistance_requests TO 'kb_api'@'localhost';
GRANT SELECT ON kapitbisigph_dev.assistance_offers TO 'kb_api'@'localhost';
```

5. Check the rights. As `kb_api`, a write such as
   `INSERT INTO kapitbisigph_dev.communities (name, city, province) VALUES ('x','y','z');`
   must fail with "command denied", and so must any read of `schema_migrations`.

The tests in `backend/test/db` run against `kapitbisigph_test` only. They are skipped when
`TEST_DATABASE_URL` is not set, and they refuse to run (before touching any data) unless it
points at exactly `kapitbisigph_test` on this computer. The migration runner and the seed also
refuse any other target. Editing a migration file after it was applied is refused, so add a new
file instead.

## Accounts and sign-in

Joining is by invitation only. Coordinators invite members by email from the app and pass
the code to them, because the app sends no email. There is no password reset.

Setup, on the local development database, after `npm run db:migrate`:

1. Run `backend/grants/phase4_grants.sql` as an administrator, with your own passwords.
2. Fill in the account lines of `backend/.env` (see `.env.example`).
3. Create each community's first coordinator: `npm run coordinator -- create`. The script
   asks for the community, email, name and password, and `promote`, `demote` and `remove`
   work the same way. It never leaves a community without an active coordinator.
4. For requests and offers, run `backend/grants/phase5_grants.sql` as an administrator
   (no new passwords).
5. For matching and handover, run `backend/grants/phase6_grants.sql` the same way.
6. For notifications, run `backend/grants/phase7_grants.sql` the same way.

Rolling back (local databases only, never production): run the files in `backend/rollbacks/`
by hand, from `0015` down to `0006`. `0015` deletes all notifications and `0013` all matching
history. `0010` to `0006` delete all account data. `0012` and `0011`
drop ownership, so withdrawn listings that were approved become public again. Nothing runs
them for you.

Sign-in limits (5 failures per 15 minutes per address and email, 10 registrations per hour
per address, 20 invitations per day per coordinator, 30 listing creates and edits per hour
per user, 20 offers of help per hour per user) are kept in memory: they reset on
restart, each server instance counts separately, and someone who knows an email address can
use up its limit from the same network address.

Before production: the session cookie requires HTTPS, and `TRUST_PROXY_HOPS` must stay `0`
until Railway's forwarding behavior is checked. Behind a proxy with `0`, all visitors look
like one address, so the address limits would be shared by everyone.

## Environment variables

Backend (`backend/.env`, see `.env.example`):

| Name | Default | Purpose |
| --- | --- | --- |
| `NODE_ENV` | `development` | `development`, `test` or `production` |
| `PORT` | `4000` | Port the API listens on |
| `DATABASE_URL` | none | The API's read-only database account. Without it, data endpoints fail and `/health` still works |
| `MIGRATION_DATABASE_URL` | none | Owner-run only (migrations and seed). The API never reads it |
| `TEST_DATABASE_URL` | none | Automated database tests only. Must be exactly `kapitbisigph_test` on this computer |
| `AUTH_DATABASE_URL` | none | Account tables only. Without it, sign-in is off |
| `APP_ORIGIN` | none | The exact origin allowed to send account changes |
| `SESSION_SECRET`, `INVITATION_HMAC_KEY` | none | Two different random secrets, 32 bytes or more, base64 |
| `TRUST_PROXY_HOPS` | `0` | Proxies to trust for the client address. Keep `0` until verified |
| `OWNER_DATABASE_URL` | none | Coordinator script only |
| `RATE_LIMIT_WINDOW_SECONDS` | `60` | Length of the rate-limit window for public data endpoints |
| `RATE_LIMIT_MAX_REQUESTS` | `60` | Requests allowed per client address in each window |

Frontend (`frontend/.env.local`, optional, see `.env.example`):

| Name | Default | Purpose |
| --- | --- | --- |
| `VITE_DEV_API_PROXY` | `http://localhost:4000` | Where the dev server forwards `/api` |

Never commit `.env` files or real secrets. `.env.example` files hold placeholders only.

The rate limiter counts per process and uses the connection's own address. Before
the API is deployed behind a proxy such as Railway's, verify how client addresses
arrive there. Until then, do not rely on it in production.

## Conventions

2-space indentation, readable (not minified) code, descriptive names, and focused
functions. Keep presentation, business logic, data access and middleware separate.
