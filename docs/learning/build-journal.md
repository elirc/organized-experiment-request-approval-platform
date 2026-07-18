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

- [`src/lib/services/request-service.ts`](/c:/Users/Owner/Desktop/z1/src/lib/services/request-service.ts)
- [`src/lib/services/workflow-service.ts`](/c:/Users/Owner/Desktop/z1/src/lib/services/workflow-service.ts)
- [`src/lib/auth/policy.ts`](/c:/Users/Owner/Desktop/z1/src/lib/auth/policy.ts)
- [`src/app/(app)/requests/[id]/page.tsx`](/c:/Users/Owner/Desktop/z1/src/app/(app)/requests/[id]/page.tsx)
- [`src/components/request-form.tsx`](/c:/Users/Owner/Desktop/z1/src/components/request-form.tsx)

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

- [`tests/service-layer.test.ts`](/c:/Users/Owner/Desktop/z1/tests/service-layer.test.ts)

What expanded in the second testing pass:

- admin workflow rule updates
- delegation permissions and audit access
- comment visibility restrictions
- reassignment side effects
- reporting and CSV export visibility

Important bug the tests caught:

- a rejected mutation poisoned the mock store write queue
- later mutations could fail with the previous error instead of their own
- the fix was applied in [`src/lib/data/store.ts`](/c:/Users/Owner/Desktop/z1/src/lib/data/store.ts)
