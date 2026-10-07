# Project Goals

## Product goal

Build a realistic internal enterprise application for managing requests and approvals such as:

- software access requests
- purchase approvals
- onboarding requests
- policy exception requests

The application should feel like a real system that internal teams could use, not a tutorial CRUD demo.

## Technical goals

- Use a modern JavaScript/TypeScript stack centered on React, Next.js, and Node-style backend patterns.
- Build with clean separation between UI, business logic, persistence, authorization, and workflow behavior.
- Favor maintainable modular design over shortcuts that make later changes fragile.
- Keep the codebase realistic enough for review and architecture practice.

## Learning goals

- Practice reading a medium-to-large codebase.
- Practice understanding tradeoffs rather than only copying patterns.
- Practice reviewing changes in PR-sized slices.
- Practice seeing where junior engineers often place logic in the wrong layer.
- Practice recognizing how stronger engineers design for change without overengineering.

## Product constraints

- The system must support multiple request types with different forms and routing rules.
- The system must support drafts, submission, approval, rejection, change requests, comments, history, and auditability.
- The system must support role-aware behavior for requester, approvers, reviewers, admins, and support staff.
- The system should leave room for future features such as escalations, conditional approvals, new dashboards, and new request types.

## Code quality constraints

- Avoid giant files and hidden business logic in React components.
- Avoid mixing authorization rules directly into presentation code.
- Avoid magical abstractions that hide important workflow behavior.
- Keep the architecture understandable enough that a reviewer can trace how a request moves through the system.

## Delivery strategy

We will build this in stages, and each major stage will include:

1. the decision to make
2. realistic options
3. tradeoff discussion
4. a recommendation
5. a recorded decision
6. implementation in reviewable slices


## Goals vs the code that shipped (verified)

| Goal or constraint | Met? | Evidence |
| --- | --- | --- |
| Multiple request types with different forms and routing | **Partly.** 4 types with distinct fields. Every default rule has the same shape: manager step, then one role-pool step | `src/lib/config/request-types.ts:170-229` |
| Drafts, submission, approval, rejection, change requests, comments, history, audit | Yes | `src/lib/services/request-service.ts:238-499` |
| Role-aware behaviour for requester, approvers, reviewers, admins, support | Yes, with separation-of-duties gaps | `src/lib/auth/policy.ts`; findings F1-F4 in `README.md` |
| "Feel like a real system, not a tutorial CRUD demo" | In workflow modelling, yes. In infrastructure, deliberately no: one JSON file, a user-id cookie, local uploads | `src/lib/data/store.ts`, `src/lib/auth/session.ts:12` |
| Avoid giant files | Mostly. The largest file is `request-service.ts` at 600 lines | `wc -l` |
| No business logic in React components | **Holds.** The 3 client components only call APIs. Pages call services | `grep -rln '"use client"' src` |
| No authorization in presentation code | **Mostly holds.** Two exceptions: the detail page computes `allowResubmit` inline (`src/app/(app)/requests/[id]/page.tsx:23-24`), and the download route duplicates `canViewRequest()` (`src/app/api/attachments/[id]/route.ts:28-36`) | — |
| A reviewer can trace how a request moves | Yes. Every transition is triggered from one 600-line file (traces in `04-workflow-engine-notes.md`) | — |

## Size of the thing you are studying

Counted with `wc -l`: `src/lib` is 2,001 lines across 14 files. `src/app/api` is 309 lines across 11 route files. Pages, layouts and components (`.tsx`) add 1,600 lines, for 3,910 lines under `src/` in total. The test file is 388 lines. That is small enough to read in full in a day, which is the best way to use this repository.
