# Request & Approval Platform

Enterprise-style internal workflow application built with:

- TypeScript
- React
- Next.js App Router
- Node-style backend service modules
- Mock-backed local persistence for learning and architecture study

## What this project is

This repo is intentionally designed to be both:

- a realistic internal request and approval platform
- a study codebase for architecture, PR review practice, and maintainability

It supports:

- request creation and draft handling
- request submission and approval routing
- request detail timelines with comments and audit history
- workflow rule administration
- delegation and reassignment
- notifications
- SLA indicators
- reporting and CSV export
- attachment uploads

## Why the infrastructure is mocked

The app uses a local file-backed mock store and local file uploads on purpose.

That choice lets the codebase spend complexity on:

- workflow design
- permission boundaries
- service-layer orchestration
- realistic module structure
- documentation and study value

instead of spending most of the project on external auth, database migrations, queues, or object storage.

Those concerns are still represented architecturally through explicit boundaries, so the app can be evolved later.

## Getting started

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

Use one of the demo users on the login page to enter the app.

## Useful commands

```bash
npm run dev
npm run lint
npm run typecheck
npm run build
```

## How to study the codebase

Start here:

- [docs/architecture/README.md](/c:/Users/Owner/Desktop/z1/docs/architecture/README.md)
- [docs/learning/README.md](/c:/Users/Owner/Desktop/z1/docs/learning/README.md)
- [docs/learning/file-reading-order.md](/c:/Users/Owner/Desktop/z1/docs/learning/file-reading-order.md)

## Important implementation boundaries

- UI pages live under [`src/app`](/c:/Users/Owner/Desktop/z1/src/app)
- shared UI components live under [`src/components`](/c:/Users/Owner/Desktop/z1/src/components)
- auth/session helpers live under [`src/lib/auth`](/c:/Users/Owner/Desktop/z1/src/lib/auth)
- request/workflow/reporting services live under [`src/lib/services`](/c:/Users/Owner/Desktop/z1/src/lib/services)
- mock persistence lives under [`src/lib/data`](/c:/Users/Owner/Desktop/z1/src/lib/data)
- domain types and request-type configuration live under [`src/lib/domain`](/c:/Users/Owner/Desktop/z1/src/lib/domain) and [`src/lib/config`](/c:/Users/Owner/Desktop/z1/src/lib/config)

