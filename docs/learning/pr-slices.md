# PR Slices

This file tracks the intended PR-like slices for the project so the code remains reviewable.

## Slice 1: Documentation foundation and architecture framing

Purpose:

- establish the product goals
- capture decision-making rules
- document the first major architecture options before implementation

Files touched:

- `docs/architecture/README.md`
- `docs/architecture/00-project-goals.md`
- `docs/architecture/01-major-decisions-log.md`
- `docs/architecture/02-architecture-options-considered.md`
- `docs/architecture/03-domain-model-notes.md`
- `docs/architecture/04-workflow-engine-notes.md`
- `docs/architecture/05-auth-and-permissions-notes.md`
- `docs/architecture/06-data-flow-notes.md`
- `docs/architecture/07-frontend-structure-notes.md`
- `docs/architecture/08-backend-services-notes.md`
- `docs/architecture/09-testing-strategy-notes.md`
- `docs/architecture/10-future-extension-risks.md`
- `docs/learning/README.md`
- `docs/learning/how-to-study-this-codebase.md`
- `docs/learning/file-reading-order.md`
- `docs/learning/feature-slices.md`
- `docs/learning/how-a-junior-should-review-this-project.md`
- `docs/learning/build-journal.md`
- `docs/learning/pr-slices.md`

Main risks:

- docs can become generic if not updated continuously
- early architecture language can drift if later implementation ignores it

Suggested review focus:

- do the docs make the architectural tradeoffs explicit?
- do the options feel realistic rather than tutorial-level?
- is the project clearly constrained to the requested stack?

Follow-up improvements:

- add implementation slice entries as code is introduced
- link slices to concrete modules and tests once they exist

## Slice 2: Application foundation and mock enterprise boundaries

Purpose:

- replace the starter app with the real platform shell
- introduce domain types, auth/session helpers, authorization policies, workflow services, and the mock data store

Files touched:

- `src/lib/domain/types.ts`
- `src/lib/config/request-types.ts`
- `src/lib/data/seed-data.ts`
- `src/lib/data/store.ts`
- `src/lib/auth/session.ts`
- `src/lib/auth/policy.ts`
- `src/lib/services/activity-service.ts`
- `src/lib/services/workflow-service.ts`

Expected review focus:

- are the boundaries clean?
- is the mock persistence isolated from the rest of the app?
- do the names communicate business intent?

## Slice 3: Core request lifecycle and approval experience

Purpose:

- implement request creation, drafts, submission, approval actions, comments, attachments, timeline, SLA, and notifications

Files touched:

- `src/lib/services/request-service.ts`
- `src/components/request-form.tsx`
- `src/components/request-action-panel.tsx`
- `src/components/request-table.tsx`
- `src/components/timeline.tsx`
- `src/app/(app)/requests/page.tsx`
- `src/app/(app)/requests/new/page.tsx`
- `src/app/(app)/requests/[id]/page.tsx`
- `src/app/(app)/requests/[id]/edit/page.tsx`
- `src/app/api/requests/route.ts`
- `src/app/api/requests/[id]/status/route.ts`
- `src/app/api/requests/[id]/comments/route.ts`
- `src/app/api/requests/[id]/attachments/route.ts`
- `src/app/api/attachments/[id]/route.ts`
- `src/app/api/requests/[id]/reassign/route.ts`

Expected review focus:

- are workflow transitions explicit and safe?
- are authorization checks centralized?
- are audit and notification side effects consistent?

## Slice 4: Admin, delegation, reporting, and study docs

Purpose:

- implement workflow rule management, delegation/reassignment, audit browsing, reporting/export, and final learning notes

Files touched:

- `src/components/workflow-rule-editor.tsx`
- `src/lib/services/admin-service.ts`
- `src/lib/services/reporting-service.ts`
- `src/app/(app)/admin/workflow-rules/page.tsx`
- `src/app/(app)/admin/delegations/page.tsx`
- `src/app/(app)/admin/audit/page.tsx`
- `src/app/(app)/reports/page.tsx`
- `src/app/(app)/notifications/page.tsx`
- `src/app/api/admin/workflow-rules/[id]/route.ts`
- `src/app/api/admin/delegations/route.ts`
- `src/app/api/reports/export/route.ts`

Expected review focus:

- does admin functionality bypass business rules unsafely?
- are extensibility points clear?
- do the docs accurately reflect the architecture that was implemented?

## Slice 5: Service-layer tests

Purpose:

- protect policy checks, workflow assignment generation, and request lifecycle transitions

Files touched:

- `tests/service-layer.test.ts`
- `src/lib/data/store.ts`
- `package.json`

Expected review focus:

- do the tests target the highest-risk logic?
- do they avoid coupling to incidental UI details?
- do they isolate state cleanly so they stay reliable?

Follow-up note:

- this slice also included a real robustness fix in the mock persistence layer after the expanded tests exposed queue poisoning after rejected writes

## Retrospective review: what each slice's reviewer should have caught

Each slice above lists "expected review focus" questions. Here are those questions answered against the merged code. Finding numbers refer to `../architecture/README.md`. All line references were verified.

### Slice 2: foundation

| Review question | Answer | Evidence |
| --- | --- | --- |
| Are the boundaries clean? | Yes for services. Three UI files import the store directly | `src/app/(app)/layout.tsx`, `src/app/(app)/notifications/page.tsx`, `src/app/login/page.tsx` |
| Is the mock persistence isolated? | Its *API* is two functions. Its *semantics* (clone, in-place write, per-process queue) leak into every guarantee | `src/lib/data/store.ts:32-55` |
| Do names communicate intent? | Mostly. `currentStepIndex` suggests a cursor, but nothing reads it | `grep -rn currentStepIndex src` |
| *Should have caught* | Cookie = user id; role pools can return the requester | F10, F2 |

### Slice 3: request lifecycle

| Review question | Answer | Evidence |
| --- | --- | --- |
| Are workflow transitions explicit and safe? | Explicit, yes. Safe, no: a later-step approver can act early, and reject leaves rows `PENDING` | F1, F5 |
| Are authorization checks centralized? | In `policy.ts`, except the download route's copy | `src/app/api/attachments/[id]/route.ts:28-36` |
| Are audit and notification side effects consistent? | Audit, yes. Notifications skip cancelled approvers | `src/lib/services/request-service.ts:425-458` |
| *Should have caught* | Unknown action is treated as request-changes; upload written before authz; reassign swallows errors; internal notes readable by requesters | F7, F12, F11; `src/app/api/requests/[id]/reassign/route.ts:16-20` |

### Slice 4: admin, delegation, reporting

| Review question | Answer | Evidence |
| --- | --- | --- |
| Does admin functionality bypass business rules unsafely? | Yes in two ways: rule edits accept any `steps` (including none), and delegations accept any ids and dates | `src/lib/services/admin-service.ts:36`, `:77-87`; F8 |
| Are extensibility points clear? | Request types are config-driven, but reporting hard-codes the type and status lists | `src/lib/services/reporting-service.ts:22`, `:28` |
| Do the docs reflect the architecture? | Not fully before this revision: validation, test status and the repository layer were overstated | corrections in `../architecture/01-major-decisions-log.md` |

### Slice 5: tests

| Review question | Answer | Evidence |
| --- | --- | --- |
| Do the tests target the highest-risk logic? | They target the right *layer*. They test the happy paths of permissions, not the abuse paths | `../architecture/09-testing-strategy-notes.md` gap table |
| Do they avoid coupling to UI details? | Yes. They import only `src/lib` modules: policy, store and services | `tests/service-layer.test.ts:7-32` |
| Do they isolate state cleanly? | The filesystem, yes. The clock, no: 2 tests depend on the real date | F14; `tests/service-layer.test.ts:91`, `:124` |

## Suggested next slices, grounded in the findings

1. **Separation of duties.** Owner check in `actOnRequest()`, requester exclusion in `resolveAssignee()` and `reassignCurrentApproval()`, with 4 new tests (F1-F4).
2. **Terminal-state cleanup.** Mark the remaining rows `SKIPPED` on reject and request-changes, and filter the dashboard by request status (F5).
3. **Boundary validation.** Use `zod`, already listed in `package.json`, in the 8 route files that read a body (all except logout, export and download) (F7).
4. **Safe uploads.** Authorize before writing, add size and type limits, sanitize `Content-Disposition` (F12).
5. **Clock injection.** Fix the two tests (F14).
