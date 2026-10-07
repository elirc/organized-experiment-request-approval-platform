# Build Journal

## 2026-03-30 - Stage 0: Foundation and decision framing

What we are doing:

- creating the architecture and learning documentation scaffold
- recording the mandatory stack constraints: JavaScript, TypeScript, React, Next.js, and Node-style backend patterns
- preparing the first major architecture decision before implementation starts

Why this matters:

- it keeps the project intentional instead of drifting into ad hoc framework code
- it creates a study trail so future review is about reasoning, not just files

Files created in this stage:

- `docs/architecture/*`
- `docs/learning/*`

What to study later:

- compare the chosen overall architecture against the rejected options
- notice how early structural decisions affect every later feature

Questions to ask yourself:

- Which option gives the cleanest home for business rules?
- Which option is easiest to grow without hiding complexity?
- Which option teaches the most useful lessons for enterprise app design?

## 2026-03-30 - Stage 1: Major architectural choices selected

What we decided:

- build a Next.js modular monolith, not a split frontend/backend service architecture
- use a session-cookie auth boundary with a local demo identity flow for learning
- model stable workflow concepts explicitly and keep request-type-specific fields flexible
- use a configuration-driven sequential workflow engine with runtime assignments
- use server-first page loading plus focused client components where interactivity matters
- keep permissions centralized in policy helpers
- use a mock file-backed store instead of introducing real infrastructure up front

Why:

- this keeps the project runnable and teachable
- it focuses the complexity budget on architecture, workflow logic, and maintainability
- it preserves a realistic migration path to more production-grade infrastructure later

What to study later:

- how the route handlers stay thin
- how the service layer owns orchestration
- how the mock store simulates persistence without infecting the rest of the codebase

## 2026-03-30 - Stage 2: Full application slice implemented

What was built:

- demo-auth login flow
- authenticated shell and role-aware navigation
- request list, create, edit, detail, comments, attachments, and workflow actions
- workflow rule admin editing
- delegation management
- audit log browsing
- reporting and CSV export
- notification center

Key files to inspect:

- [`src/lib/services/request-service.ts`](../../src/lib/services/request-service.ts)
- [`src/lib/services/workflow-service.ts`](../../src/lib/services/workflow-service.ts)
- [`src/lib/auth/policy.ts`](../../src/lib/auth/policy.ts)
- [`src/app/(app)/requests/[id]/page.tsx`](../../src/app/(app)/requests/[id]/page.tsx)
- [`src/components/request-form.tsx`](../../src/components/request-form.tsx)

Why this matters:

- these files show the main architectural boundaries in action
- they are the best places to study how the design choices became implementation choices

Questions to ask yourself:

- does the route handler contain business logic it should not own?
- does the service layer know too much about presentation?
- do comments, notifications, and audit events happen consistently for state-changing actions?
- where would you add a new request type with the least duplication?

## 2026-03-31 - Stage 3: Testing slice

What we are doing:

- adding focused tests around the service layer and policy layer
- keeping the test runner intentionally lightweight
- isolating test data from the live mock data directory

Why this matters:

- the most expensive regressions in this app are workflow and permission regressions
- strong tests should protect business rules before they protect cosmetics

Files added:

- [`tests/service-layer.test.ts`](../../tests/service-layer.test.ts)

What expanded in the second testing pass:

- admin workflow rule updates
- delegation permissions and audit access
- comment visibility restrictions
- reassignment side effects
- reporting and CSV export visibility

Important bug the tests caught:

- a rejected mutation poisoned the mock store write queue
- later mutations could fail with the previous error instead of their own
- the fix was applied in [`src/lib/data/store.ts`](../../src/lib/data/store.ts)

## Retrospective: journal claims vs the code (added in a later review)

The entries above were written during the build. Each claim below was checked against the current source. Finding numbers refer to `../architecture/README.md`.

| Journal claim | Stage | Verdict | Evidence |
| --- | --- | --- | --- |
| "build a Next.js modular monolith" | 1 | True | `src/app` + `src/lib/services` |
| "session-cookie auth boundary" | 1 | True as wording; the cookie holds the raw user id | `src/lib/auth/session.ts:12`, F10 |
| "keep permissions centralized in policy helpers" | 1 | Mostly. One inline copy in the download route | `src/app/api/attachments/[id]/route.ts:28-36` |
| "how the route handlers stay thin" | 1 | True. The longest route file is 51 lines | `wc -l src/app/api/**/route.ts` |
| "how the mock store simulates persistence without infecting the rest of the codebase" | 1 | **Partly.** 11 files import `store.ts`, including three UI files that read the DB directly instead of through a service: `src/app/(app)/layout.tsx`, `src/app/(app)/notifications/page.tsx` and `src/app/login/page.tsx`. Every service also receives and mutates the *whole* DB object | `grep -rln "lib/data/store" src` |
| Stage 2 feature list (login, shell, requests, rules, delegation, audit, reports, notifications) | 2 | All present. Notifications cannot be marked read | No code writes `readAt` |
| "do comments, notifications, and audit events happen consistently for state-changing actions?" | 2 | Audit: yes, always in the same write. Notifications: not for approvers of steps cancelled by a reject | `src/lib/services/request-service.ts:425-441` |
| "isolating test data from the live mock data directory" | 3 | True | `tests/service-layer.test.ts:38-55` |
| "comment visibility restrictions" tested | 3 | Only *writing* is restricted and tested. Reading is not restricted (F11) | `tests/service-layer.test.ts:252-285`, `request-service.ts:189-191` |
| "a rejected mutation poisoned the mock store write queue ... fix in store.ts" | 3 | The fix is real: `.catch(() => undefined)` at `store.ts:44`. Reproduced: a failed write followed by a good write lands. Covered only indirectly, by the comments test | `src/lib/data/store.ts:43-51` |

## What the journal did not record

- **No concurrency or separation-of-duties decision.** Nothing in Stages 0-3 asks whether a requester can approve their own request. The code allows it in four ways (F1-F4).
- **The seed data shows the problem.** `req-onboarding-1` was requested by Marcus (`src/lib/data/seed-data.ts:124`), and its manager review was assigned to and approved by Marcus (`:202`, `:205`).
- **The tests were written against a fixed date.** The delegation window in the seed ends 2026-04-02 (`seed-data.ts:324`). Two tests have depended on it ever since (F14).
