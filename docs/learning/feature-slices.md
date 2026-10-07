# Feature Slices

We intend to build this project in slices that map to realistic features:

- project setup and architecture foundation
- domain model and persistence setup
- auth and role scaffolding
- request draft and submission flow
- approval workflow execution
- comments, notes, and timeline
- workflow rule admin management
- delegation and reassignment
- SLA and overdue behavior
- reporting and export basics
- testing hardening and documentation pass

Each slice should be small enough to review but meaningful enough to teach something about the system.

Implementation emphasis for this learning build:

- infrastructure that is hard to set up but not central to the lesson is mocked behind boundaries
- architecture that teaches maintainability is implemented explicitly
- each slice should still feel like a plausible internal-tool code review


## Slice status, checked against the code

| Slice | Main files | Built? | Known gaps (finding numbers from `../architecture/README.md`) |
| --- | --- | --- | --- |
| Project setup and architecture foundation | `package.json`, `docs/` | yes | 8 dependencies are never imported (see `../architecture/10-future-extension-risks.md`) |
| Domain model and persistence | `src/lib/domain/types.ts`, `src/lib/data/store.ts`, `seed-data.ts` | yes | Non-atomic writes and unqueued reads (F13) |
| Auth and role scaffolding | `src/lib/auth/session.ts`, `policy.ts`, `src/app/login/page.tsx` | yes | The cookie is the raw user id (F10) |
| Request draft and submission | `request-service.ts:238-339`, `src/components/request-form.tsx` | yes | No route-level validation; an unknown `requestId` creates a new request (`request-service.ts:250-266`) |
| Approval workflow execution | `request-service.ts:341-460`, `workflow-service.ts` | yes | F1, F2, F3, F5, F6, F7, F8, F9 |
| Comments, notes, timeline | `request-service.ts:462-499`, `:196-222`, `src/components/timeline.tsx` | yes | Internal notes are visible to requesters (F11); empty comments are accepted |
| Workflow rule admin | `admin-service.ts:11-48`, `workflow-rule-editor.tsx` | yes | Steps can be edited but not added or removed in the UI; the API accepts anything (F8) |
| Delegation and reassignment | `admin-service.ts:62-97`, `request-service.ts:540-599` | yes | Delegations are unvalidated; reassignment has no SoD or status check (F4, F5) |
| SLA and overdue | `workflow-service.ts:116-119`, `src/lib/utils/format.ts`, `src/components/sla-badge.tsx` | yes (display only) | No escalation or reminder; `slaHours: 0` makes requests overdue on arrival |
| Reporting and export | `reporting-service.ts`, `src/app/api/reports/export/route.ts` | yes | No CSV formula neutralization; `formData` never reported on |
| Testing hardening and documentation | `tests/service-layer.test.ts` | partly | 11 tests; none cover F1-F12; 2 are date-bombed (F14) |

## Exercise: build the next slice

**Goal.** Add a "withdraw request" action for the requester while the request is `IN_REVIEW`.
**Check.** You should touch `RequestActionInput.action` (`request-service.ts:52`), a new branch in `actOnRequest()` placed *before* the `canTakeWorkflowAction()` guard at `:375` (as resubmit is), a policy helper in `policy.ts`, the route cast at `src/app/api/requests/[id]/status/route.ts:14`, and the panel buttons. You need a new status value in `RequestStatus` (`types.ts:16-21`) and a label in `STATUS_LABELS` (`src/lib/config/request-types.ts:158-164`). Remaining `PENDING` rows must be closed, or you will recreate F5.
