# Kapit-Bisig PH

Community assistance and volunteer coordination platform for the Philippines.
The MVP covers one pilot community and a non-emergency journey:
request, offer, match, acceptance, coordination, handover, confirmation.

The product plan is `docs/KAPIT_BISIG_SYSTEM_PLAN.md`. It is the source of truth
for scope. Do not overwrite it.

## Status: Phase 1 (project foundation only)

Phase 1 provides a runnable frontend shell and a backend with a health endpoint.
It has no database, no business endpoints, and no authentication logic.

Not built yet, because their design is unresolved: database schema and migrations,
authentication, email and contact verification, contact methods and consent,
contact reveal, consent revocation, cross-match locking, notifications, geofencing,
payments, and AI features.

The database is documented as MySQL in the plan. Its version, storage engine,
isolation level and hosting configuration are not verified, so nothing here
configures or assumes them.

## Layout

```
backend/    Express + TypeScript API
  src/config        environment loading and validation
  src/routes        route registration (one router per feature module)
  src/controllers   HTTP handling
  src/services      business logic
  src/models        data access (empty in Phase 1)
  src/middleware    request logging, 404, centralized error handling
  src/utils         shared helpers (HttpError, validation)
  test/             automated tests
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

## Environment variables

Backend (`backend/.env`, see `.env.example`):

| Name | Default | Purpose |
| --- | --- | --- |
| `NODE_ENV` | `development` | `development`, `test` or `production` |
| `PORT` | `4000` | Port the API listens on |

Frontend (`frontend/.env.local`, optional, see `.env.example`):

| Name | Default | Purpose |
| --- | --- | --- |
| `VITE_DEV_API_PROXY` | `http://localhost:4000` | Where the dev server forwards `/api` |

Never commit `.env` files or real secrets.

## Conventions

2-space indentation, readable (not minified) code, descriptive names, and focused
functions. Keep presentation, business logic, data access and middleware separate.
