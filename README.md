# Career Dashboard

Personal web app to organize job search, learning activities, and development projects.

## Goal

Career Dashboard helps organize competing priorities in one place:

- Job applications (companies, roles, statuses, interviews, next actions, history).
- English study (sessions, goals, vocabulary, progress).
- Technical interview prep (drills, topics, evaluations, gaps).
- Marketplace Engineering project (milestones, tasks, learnings).
- Daily/weekly routine and tasks (todos, time tracking, completion history).
- Dashboard (daily/weekly progress, applications by status, time per goal).

Single-user first, designed with per-user isolation so it can evolve to multi-user later. No organizations, teams, or commercial features in this stage.

## Stack

- React + Vite + TypeScript
- Tailwind CSS v4
- React Router
- pnpm

Planned (not integrated yet): AWS Amplify Gen 3, managed PostgreSQL, Better Auth, PostgREST-compatible Data API. See roadmap.

## Current status

Frontend skeleton only. No backend, no real authentication, no database, no AWS resources. Pages render with empty states and the backend client returns empty data until E2.

## Requirements

- Node.js (verified with v26.15.0)
- pnpm 12.x

No Node version manager changes required.

## Install and run

```powershell
cd career-dashboard
pnpm install
pnpm dev
```

Production build:

```powershell
pnpm build
pnpm preview
```

Environment (planned for E2, no real values yet):

```powershell
Copy-Item .env.example .env
```

`.env` is git-ignored. Never commit secrets.

## Project structure

```text
src/
  app/            router, layout, providers
  features/       dashboard, tasks, applications, english, interviews,
                  marketplace, objectives, auth (pages only, no logic yet)
  shared/components/  Button, Input, Select, Card, EmptyState, LoadingState, ErrorState
  lib/            backend interface + local stub client, helpers
  styles/         Tailwind entry + theme
```

Components never import a backend SDK directly. They will use the `BackendClient` interface in `src/lib/backend.ts`.

## Roadmap (summary)

- E0: planning, architecture, multi-user design with PostgreSQL RLS.
- E1: local React + Vite frontend shell (this stage).
- E2: AWS integration, persistence, auth (pending authorization).
- E3+: dashboard + daily tasks, job tracking, English + interviews,
  marketplace tracking, history/metrics, hardening and deploy.

## Notes

Work in progress. Scope is intentionally small: useful job-search and routine tracking first, no unnecessary features. Costs must stay at USD 0 unless explicitly authorized.
