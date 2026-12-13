# BinaryJOB (MERN Task Management / Jira-lite)

A multi-company task management app (SaaS-ready) built with **MongoDB, Express, React (Vite), Node.js**.

## Features (implemented foundation)

- **Super Admin (platform)**
  - Register companies and set limits (`maxUsers`, `maxProjects`)
  - View platform stats
  - Activate/deactivate companies
- **Multi-company users**
  - A global user can belong to **multiple companies** (company memberships)
  - Company switcher in the app
- **Company admin/owner**
  - Add members to a company (reuses existing global user by email, or creates a new one)
  - Create roles and task workflow states
  - Create projects (limit enforced)
  - Assign company members to projects (members can be in multiple projects)
- **Tasks**
  - Create tasks per project (with optional image attachments)
  - Day-wise planning via `plannedDate` and due dates
  - Assign project members
  - Change task state with notes (activity timeline)
  - "My Tasks" view

## Tech

- Backend: Node.js, Express, MongoDB/Mongoose, JWT auth, Zod validation, Multer uploads
- Frontend: React + Vite, Tailwind CSS, TanStack Query, React Router, Axios
- UI structure: **Atomic design** (`atoms`, `molecules`, `organisms`, `templates`, `pages`)

## Project structure

```text
backend/    # Express API
frontend/   # React (Vite) app
```

## Setup

### 1) Backend

```bash
cd backend
cp .env.example .env
npm install
npm run seed
npm run dev
```

Backend runs on `http://localhost:5000`.

### 2) Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Frontend runs on `http://localhost:5173`.

## Seed credentials

Seed values come from `backend/.env` (see `backend/.env.example`):

- `SEED_SUPER_ADMIN_EMAIL` / `SEED_SUPER_ADMIN_PASSWORD`
- Optional demo company owner: `SEED_COMPANY_OWNER_EMAIL` / `SEED_COMPANY_OWNER_PASSWORD`

Run:

```bash
cd backend
npm run seed
```

The seed is idempotent (safe to run multiple times).

## API overview

- `POST /api/v1/auth/login`
- `GET /api/v1/auth/me`
- `POST /api/v1/platform/companies` (super admin)
- `GET /api/v1/platform/stats` (super admin)
- Company-scoped routes under `/api/v1/companies/:companyId/...`
  - members, roles, task-states, projects, tasks

## Notes / next improvements

- Add role editing UI + finer permission guards per action in UI
- Add project archiving, task comments endpoint UI, and attachment upload from task detail
- Add pagination/search on large lists and more dashboard charts
- Move uploads to S3-compatible storage for production SaaS
- Add tests (API + UI) and Docker Compose for local setup

## Security configuration

The API applies these controls in code; a few deployment-level items remain for you to enable:

- **Secrets**: production refuses to start unless `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` are set to different 32+ character values. Generate them with
  `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` and keep `.env` at mode `600`.
- **First login**: accounts created by the seed script, or reset by an admin/super admin, must choose a new password before using the workspace. The seed script refuses to run with `NODE_ENV=production`.
- **Passwords**: minimum 12 characters with upper/lowercase letters, a number and a symbol. Login is rate limited and an account locks for 15 minutes after 5 failed attempts.
- **Sessions**: refresh tokens are stored hashed, rotate on every refresh, and reuse revokes all sessions. Password changes/resets bump `tokenVersion`, invalidating existing access and refresh tokens. Access tokens live in memory only; the refresh token is an httpOnly cookie.
- **Uploads**: only JPG/PNG/WebP/GIF are accepted, verified by magic bytes rather than filename or MIME header alone, and local files are served with `nosniff` and `Content-Disposition: attachment` to configured client origins. Use Cloudinary (recommended) for production.
- **CSRF / proxy**: cookie endpoints and login check `Origin`/`Referer` against `CLIENT_URL(S)`. Set `TRUST_PROXY` only when the API is genuinely behind a trusted proxy, and use `CSRF_PROTECTION=false` only if a proxy already enforces it.
- **CSP**: `frontend/index.html` includes a restrictive Content-Security-Policy meta tag. If you deploy behind a server, also send the equivalent `Content-Security-Policy` and HSTS headers there.
- **Remaining deploy-level work**: enable MFA/SSO at the identity layer, serve attachments from a private CDN/bucket with signed URLs, terminate TLS at the edge, and use a secret manager instead of a file-based `.env`.
