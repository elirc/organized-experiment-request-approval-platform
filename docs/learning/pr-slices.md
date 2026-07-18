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
