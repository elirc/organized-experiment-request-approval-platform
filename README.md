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
npm test
```

`npm test` runs `tsx --test tests/*.test.ts` (see `package.json`). Mock data lives in `data/mock-db.json`, which is created from the seed on first read. Set `RAP_DATA_DIRECTORY` to put it elsewhere. Delete the file to reset the demo. Uploaded files go to `uploads/<requestId>/`. Both paths are git-ignored, except `uploads/.gitkeep`.

## How to study the codebase

Start here:

- [docs/architecture/README.md](docs/architecture/README.md)
- [docs/learning/README.md](docs/learning/README.md)
- [docs/learning/file-reading-order.md](docs/learning/file-reading-order.md)

## Important implementation boundaries

- UI pages live under [`src/app`](src/app)
- shared UI components live under [`src/components`](src/components)
- auth/session helpers live under [`src/lib/auth`](src/lib/auth)
- request/workflow/reporting services live under [`src/lib/services`](src/lib/services)
- mock persistence lives under [`src/lib/data`](src/lib/data)
- domain types and request-type configuration live under [`src/lib/domain`](src/lib/domain) and [`src/lib/config`](src/lib/config)


## Demo users (from `src/lib/data/seed-data.ts:13-71`)

| Id | Roles | Why it matters when you test |
| --- | --- | --- |
| `user-alice` | EMPLOYEE | The usual requester. Her manager is Marcus |
| `user-marcus` | EMPLOYEE, MANAGER | Has no manager of his own, so his manager steps fall back to Sam |
| `user-fiona` | EMPLOYEE, FINANCE | The first FINANCE user, so she gets every finance step, including on her own purchases |
| `user-ian` | EMPLOYEE, IT | The first IT user |
| `user-clara` | EMPLOYEE, COMPLIANCE | Can read the audit log |
| `user-olivia` | EMPLOYEE, ADMIN | Can act on any in-review request |
| `user-sam` | EMPLOYEE, SUPPORT | Can act on any in-review request; the fallback approver |

## Verified state of the project

The feature list above is accurate: every bullet has working code behind it. What the list does not say is how strong the guarantees are. The table below summarizes the review. Full evidence is in [docs/architecture/README.md](docs/architecture/README.md).

| Area | Status |
| --- | --- |
| Request lifecycle (draft, submit, approve, reject, changes, resubmit) | Implemented in `src/lib/services/request-service.ts` |
| Separation of duties | **Not enforced.** A requester can end up approving their own request in four ways, and a later-step approver can approve an earlier step (findings F1-F4) |
| Internal notes | Only authorized roles can write them, but **requesters can read them** (F11) |
| Input validation | Domain checks on submit only. Route handlers do not validate. `zod` is installed but unused |
| Persistence | One JSON file, rewritten in place. Writes are serialized within one process; reads are not (F13) |
| Auth | Demo switcher. The cookie holds the raw user id (F10) |
| Uploads | Stored under `uploads/`, but written before the permission check, with no size or type limits (F12) |
| Tests | 11 service-layer tests; 2 depend on a delegation window that ended on 2026-04-02 (F14) |

## About these docs

`appointment-scheduling-platform/` is a folder of 10 Markdown planning files for a *different* app. It contains no code. Each of those files now opens with a note that says so. They were not otherwise expanded.

In this revision, the existing text was kept, factual errors were corrected in place (marked "Correction" or "Update"), machine-specific `/c:/Users/...` links were replaced with repository-relative ones, and verified sections were appended. Every `file:line` was checked with `grep -n`/`cat -n`. "Reproduced" findings were run as hand-copied functions under `node --test` (Node v22.16.0), 10 scratch tests in all. The project's own suite was not run, because dependencies are not installed.

Word counts (`wc -w` over all `.md` files): 9,277 before, 20,507 after (2.21x). For the request-approval docs alone (excluding `appointment-scheduling-platform/`): 5,901 to 16,081 (2.73x). **Honesty cap:** the target was a 5-7x expansion, but the code under `src/` is only 3,910 lines, with one 600-line service holding nearly all the behaviour. Going further would have meant restating the same traces or speculating, so the expansion was deliberately stopped here. The 10 appointment-scheduling files received only the status note.
