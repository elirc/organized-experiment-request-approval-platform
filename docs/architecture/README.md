# Architecture Documentation

This folder records the important technical decisions for the Request & Approval Platform as we make them.

The project is intentionally being built as both:

- a realistic enterprise-style internal web application
- a study artifact for architecture, maintainability, and review practice

Core stack constraints for this project:

- TypeScript
- JavaScript ecosystem tooling
- React
- Next.js
- Node-style backend patterns

How to use these docs:

- Read [00-project-goals.md](../../docs/architecture/00-project-goals.md) first to understand the product and learning goals.
- Read [01-major-decisions-log.md](../../docs/architecture/01-major-decisions-log.md) to see which choices were made and when.
- Read [02-architecture-options-considered.md](../../docs/architecture/02-architecture-options-considered.md) to study alternatives, rejected ideas, and tradeoffs.
- Use the topic files to understand how the final codebase is shaped by each decision.

Decision-making rule for this project:

- Major architectural choices are presented with multiple options before implementation proceeds.
- The chosen option is documented immediately after selection.
- Rejected options remain documented so future reviewers can understand why they were not chosen.


## Map of the running code (verified)

The numbered notes describe intent. This table says where each concern actually lives. Line counts come from `wc -l`.

| Concern | File | Lines | What it really does |
| --- | --- | --- | --- |
| Persistence | `src/lib/data/store.ts` | 55 | Reads and rewrites one JSON file, `data/mock-db.json` (or `$RAP_DATA_DIRECTORY/mock-db.json`). Seeds it on first read (`:21-30`). Writes go through an in-process promise queue (`:7`, `:43-51`). |
| Seed | `src/lib/data/seed-data.ts` | 351 | 7 users, 4 requests, 6 approval rows, 2 comments, 4 audit events, 1 delegation, 2 notifications. |
| Domain types | `src/lib/domain/types.ts` | 185 | Plain TypeScript interfaces. There are no classes and no runtime validation. |
| Request types and default rules | `src/lib/config/request-types.ts` | 230 | 4 request types. Each default rule has 2 steps: a manager step, then a role-pool step (`:170-229`). |
| Authorization | `src/lib/auth/policy.ts` | 63 | 10 pure functions over `User`, `RequestRecord` and the DB snapshot. |
| Identity | `src/lib/auth/session.ts` | 64 | The `rap_session` cookie holds the raw user id (`:12`, `:42-52`). |
| Workflow runtime | `src/lib/services/workflow-service.ts` | 159 | Assignee resolution, delegation, SLA due date, terminal status. |
| Orchestration | `src/lib/services/request-service.ts` | 600 | Save or submit, act (approve, reject, request changes, resubmit), comment, attach, reassign. |
| Admin, dashboard, reporting | `admin-service.ts`, `dashboard-service.ts`, `reporting-service.ts` | 110, 53, 58 | Rule and delegation editing, audit list, counts, CSV. |
| HTTP boundary | `src/app/api/**/route.ts` | 11 files | Mutations and downloads. None of them validates input (see `08-backend-services-notes.md`). |
| Tests | `tests/service-layer.test.ts` | 388 | 11 `serialTest` cases (see `09-testing-strategy-notes.md`). |

## Verified findings (read these before changing workflow or permissions)

"Reproduced" means the function bodies were copied by hand (types stripped) into a scratch `.mjs` file and run with `node --test` on Node v22.16.0. The quoted lines are real output from those runs. "Traced" means the path was followed by hand through the source. The repository's own suite was **not** run during this review, because `node_modules` is absent and installing was out of scope.

**Separation of duties: can a requester approve their own request? Yes, by four routes (F1-F4).**

- **F1. A later-step approver can approve the current, earlier step (Reproduced).** `canTakeWorkflowAction()` returns true if the user has *any* `PENDING` row on the request (`src/lib/auth/policy.ts:52-57`). `actOnRequest()` then acts on `getCurrentAssignment()`, which is the lowest-sequence `PENDING` row (`src/lib/services/request-service.ts:379-382`, `src/lib/services/workflow-service.ts:34-41`). It never checks that this row belongs to the caller. Alice submits software access, and Ian (the IT step) clicks Approve twice:
  ```
  assignments: 0:Manager review->user-marcus | 1:IT approval->user-ian
  after ian approve #1: Manager review APPROVED actedBy user-ian request IN_REVIEW
  after ian approve #2: request APPROVED
  ```
  The two-step rule collapses into one person.
- **F2. Role pools can pick the requester (Reproduced).** For `ROLE_POOL` steps, `resolveAssignee()` takes the first user with the role (`workflow-service.ts:70-72`) and never excludes the requester:
  ```
  fiona PURCHASE: 0:Manager review->user-sam | 1:Finance approval->user-fiona
  ian SOFTWARE_ACCESS: 0:Manager review->user-sam | 1:IT approval->user-ian
  fiona canTakeWorkflowAction on own request: true
  fiona approved her own purchase alone -> status APPROVED
  ```
  (Fiona's manager step goes to Sam because she has no `managerId`, so the SUPPORT fallback at `:74-82` applies. Fiona then approves both steps herself, by F1.) The seed data already contains this pattern. Marcus is the requester of `req-onboarding-1` (`src/lib/data/seed-data.ts:124`), and the manager-review row for it is assigned to and acted on by Marcus (`:202`, `:205`).
- **F3. ADMIN and SUPPORT can act on any in-review request, including their own (Reproduced).** `policy.ts:48-50` returns true for those roles before any assignment check. `olivia own purchase -> APPROVED`.
- **F4. Reassignment can target the requester (Reproduced).** `reassignCurrentApproval()` accepts any existing user id (`request-service.ts:559-571`). Only the UI dropdown leaves the requester out (`availableAssignees`, `request-service.ts:234`). Output: `alice can act on own request after reassign: true`.

**Workflow state**

- **F5. Reject and request-changes leave later steps `PENDING` (Reproduced).** Only the current row is updated (`request-service.ts:425-458`). Output: `after reject: REJECTED approvals 0:REJECTED | 1:PENDING`. Knock-on effects (Traced): the stale row shows up in "my pending approvals" on the dashboard, because `dashboard-service.ts:10-14` filters on approval status only. `getCurrentAssignment()` still returns it, so the detail page shows the Reassign panel on a rejected request (`src/app/(app)/requests/[id]/page.tsx:189`). Reassignment then works and sends an "Approval reassigned to you" notification. Output: `reassign on REJECTED request succeeded; pending rows: 1`.
- **F6. A double-submit by ADMIN or SUPPORT approves two steps (Reproduced with a copy of the write queue).** The queue serializes the two calls (`src/lib/data/store.ts:43-51`). The second call re-reads, finds the next `PENDING` row, and approves that too: `two concurrent approve calls by SUPPORT: fulfilled,fulfilled -> request APPROVED`. For a plain assignee, the second call is correctly refused: `fulfilled,rejected:You do not have permission to act on this request.` The status payload carries no expected step or approval id (`src/app/api/requests/[id]/status/route.ts:13-16`), so the server cannot tell a double-click from two decisions. The button disabling in `request-action-panel.tsx` only protects one browser tab.
- **F7. Any unknown action string means "request changes" (Reproduced).** The route casts the JSON (`status/route.ts:13-16`). `actOnRequest()` handles `"approve"` and `"reject"`, and everything else falls through to the changes-requested branch (`request-service.ts:444`). Output: `action 'approve_typo' -> CHANGES_REQUESTED`.
- **F8. A rule with zero steps strands requests (Reproduced).** `updateWorkflowRule()` stores whatever `steps` array it receives (`src/lib/services/admin-service.ts:36`). Submission still sets `IN_REVIEW` (`request-service.ts:308-309`), but no approval rows are created. Output: `status IN_REVIEW approvals 0`, then `admin approve -> No pending approval exists.` The rule editor UI can only edit existing steps (`src/components/workflow-rule-editor.tsx:119`), so this needs a direct API call.
- **F9. The two re-entry paths treat history differently (Traced).** Resubmitting through the action panel deletes *every* approval row for the request (`request-service.ts:360`). Editing and submitting through the form keeps the non-`PENDING` rows (`:316-318`). Earlier approve and changes-requested decisions survive in one path and vanish in the other. In both paths, audit events remain.

**Security and durability**

- **F10. The session cookie is the user id (Traced).** `getCurrentUser()` trusts `rap_session` verbatim (`src/lib/auth/session.ts:12-19`). User ids are readable strings such as `user-olivia` (`seed-data.ts:56`). Setting that cookie by hand makes you an admin. The cookie is `secure: false` (`session.ts:46`). This is acceptable for a demo switcher, but the docs call it a "session cookie boundary" without saying it is unsigned.
- **F11. Internal notes are shown to requesters (Reproduced for the query, Traced for the UI).** `canAddInternalComment()` gates *writing* (`request-service.ts:478-480`). `getRequestDetail()` returns every comment (`:189-191`) and puts each one in the timeline (`:209-218`). `timeline.tsx:22` just labels it "Internal note". Output: `comments returned (no viewer filter): INTERNAL,REQUESTER_VISIBLE`.
- **F12. Uploads are written before authorization (Traced).** The upload route only requires *some* logged-in user (`src/app/api/requests/[id]/attachments/route.ts:17`). It creates `uploads/<id>` from the raw route param (`:26-27`) and writes the file (`:34`). Only then does `attachFileMetadata()` check `canViewRequest()` (`request-service.ts:515-517`). A forbidden or nonexistent request therefore still leaves the file on disk. There is no size limit and no type allow-list. The client-supplied `file.type` is stored (`:40`) and replayed as `Content-Type` on download. The original, unsanitized `fileName` is interpolated into `Content-Disposition` (`src/app/api/attachments/[id]/route.ts:47-48`). `sanitizeFileName()` itself is sound for the stored name: `sanitize: .._.._evil_name.html`, and a UUID prefix is added. Whether an encoded `..` in the `[id]` segment can escape `uploads/` depends on how Next.js decodes params. That was **not** verified here and is left as an open question.
- **F13. Writes are not atomic and reads are not queued (Traced).** `updateDatabase()` rewrites the file in place with `fs.writeFile` (`store.ts:50`). `readDatabase()` (`:32-36`) is outside the queue, so a page render that coincides with a write can read a half-written file and fail in `JSON.parse`. A crash mid-write corrupts the only copy. The queue is a module-level variable (`:7`), so it serializes within one Node process only. On the plus side, mutations run on a deep clone (`:47`), so a thrown error writes nothing at all. Each `updateDatabase` call is all-or-nothing, which is the closest thing this app has to a transaction.
- **F14. The delegation tests are date-bombed (Reproduced for the logic, Traced for the tests).** `isDelegationActive()` compares against today's date (`workflow-service.ts:47-50`). The only seeded delegation runs from 2026-03-28 to 2026-04-02 (`seed-data.ts:323-324`). `tests/service-layer.test.ts:91` and `:124` expect Marcus's work to go to Sam. Output on the review date: `seed window 2026-03-28..2026-04-02 active? false` and `step0 assignedToUserId today: user-marcus`. Those two tests should fail on any run after 2026-04-02.

## Implemented vs claimed (summary)

| Claim in these docs | Verdict | Evidence |
| --- | --- | --- |
| "Boundary validation in API routes" (`01`) | **Not implemented.** Routes cast `request.json()`. `zod` is a dependency but is imported nowhere under `src/`. | `src/app/api/requests/route.ts:9`, `status/route.ts:13-16` |
| "Mock persistence behind repositories/store helpers" (`01`) | Store helpers only. There is no repository layer, and services mutate the whole DB object. | `store.ts:38-55` |
| "RBAC plus request-context policy checks" (`01`, `05`) | Implemented, with the separation-of-duties gaps in F1-F4. | `policy.ts:43-58` |
| Sequential workflow engine | Implemented. "Sequential" is enforced only by `getCurrentAssignment()` ordering, not by who may act (F1). | `workflow-service.ts:34-41` |
| Delegation | Implemented at submission time only. Changing a delegation does not move already-created rows. | `workflow-service.ts:52-61`, `:86` |
| Testing "deferred" (`01`) | Out of date: 11 service tests exist. | `tests/service-layer.test.ts` |
| Notifications | Created synchronously in the same write. Nothing ever sets `readAt`, so "Unread" never clears. | `grep -rn readAt src` finds only reads |
| `SKIPPED` approval status | Declared, never assigned. | `src/lib/domain/types.ts:29` |
