# How To Study This Codebase

Recommended study method:

1. Start with the architecture docs before reading implementation files.
2. Understand the domain language before focusing on frameworks.
3. Trace one user action end-to-end, such as "submit purchase request."
4. Notice where validation, permissions, workflow transitions, persistence, and UI responsibilities are separated.
5. Compare what was built with the rejected options in the architecture notes.

Questions to ask while studying:

- Where does a request change state?
- Where does the system decide who can act?
- Where are audit events created?
- Which files are orchestration layers versus reusable domain logic?
- What would I have done differently if I were building this from scratch?


## Worked trace: "submit purchase request" (step 3 above, done for you)

Alice fills the purchase form and clicks Submit. All line numbers were verified.

1. `src/components/request-form.tsx:41-70`: `submit("submit")` POSTs JSON to `/api/requests` (`:45`). On success it navigates with `router.push` (`:68`).
2. `src/app/api/requests/route.ts:8`: `requireAuthenticatedApiUser()` turns the `rap_session` cookie into a `User` (`src/lib/auth/session.ts:10-20`).
3. `route.ts:9`: the body is cast to `RequestMutationInput`; nothing checks its shape.
4. `src/lib/services/request-service.ts:242-246`: trim, then `validateRequestFields()`. For `PURCHASE`, `amount` must be finite and positive (`:94-100`). A failure throws here, *before* any write, and the route answers 400 (`route.ts:13-17`).
5. `:248`: `updateDatabase()` (`src/lib/data/store.ts:38-55`) queues the mutation and hands it a deep clone.
6. `:265-289`: new `RequestRecord`, number `REQ-${1024 + db.requests.length}` (`src/lib/utils/ids.ts`), audit `REQUEST_CREATED`.
7. `:306-319`: active rule `wr-purchase`, status `IN_REVIEW`, `dueAt` = now + 72 h (`src/lib/config/request-types.ts:193`), two approval rows from `buildAssignmentsForSubmission()`.
8. `:321-335`: audit `REQUEST_SUBMITTED`, a notification to Alice, and a notification to the step-0 assignee.
9. `store.ts:50`: the whole clone is written back. Steps 6-8 are now on disk together.

**Who gets step 0 today?** Marcus. On 2026-03-31 it would have been Sam, because of the seeded delegation (`src/lib/data/seed-data.ts:318-328`) and the real-clock check (`src/lib/services/workflow-service.ts:47-50`). That date dependence is finding F14 in `../architecture/README.md`.

## Answers to the five questions above

| Question | Answer |
| --- | --- |
| Where does a request change state? | Only in `request-service.ts` (`saveRequest`, `actOnRequest`) and `applyTerminalStatus()` (`workflow-service.ts:147-158`) |
| Where does the system decide who can act? | `canTakeWorkflowAction()` (`src/lib/auth/policy.ts:43-58`). But note that `actOnRequest()` then picks the row itself (`request-service.ts:379-382`), finding F1 |
| Where are audit events created? | `appendAuditEvent()` (`src/lib/services/activity-service.ts:4-13`), called from services and the login/logout routes |
| Orchestration vs reusable domain logic? | Orchestration: `request-service.ts`, `admin-service.ts`. Reusable: `policy.ts`, most of `workflow-service.ts`, `format.ts` |
| What would I do differently? | Start with the senior review table in `how-a-junior-should-review-this-project.md` |

## Exercise ladder: study

**Goal 1.** Without running anything, write the request number the next new request will get on a fresh seed.
**Check:** `REQ-1028`. There are 4 seeded requests, and `createRequestNumber(4)` gives `1024 + 4`.

**Goal 2.** Trace "Clara requests changes on `req-policy-1`" and say what Marcus can do next.
**Check:** the seed already holds that state (`seed-data.ts:149`). Marcus can edit and resubmit, because `canEditRequest()` allows `CHANGES_REQUESTED` (`policy.ts:27-29`). Resubmitting through the action panel deletes both old approval rows (`request-service.ts:360`).

**Goal 3.** Find one place where the code and these docs disagreed before this revision.
**Check:** any row marked "Correction" in `../architecture/01-major-decisions-log.md`. For example, the routes do no validation.

## Debugging drill

| You see | Start at |
| --- | --- |
| "Purchase amount must be a positive number." for `amount: "1,800"` sent straight to the API | `request-service.ts:95`: `Number("1,800")` is `NaN` (checked in Node). In the browser, the `type="number"` input (`src/components/request-form.tsx:149`) stops you typing it |
| A new request is created when you meant to edit | `request-service.ts:250-266`: the `requestId` did not match, so the create branch ran |
| "No active workflow rule for PURCHASE" | Someone posted `active: false` to `/api/admin/workflow-rules/[id]`. The editor UI has no toggle for it, but `src/lib/services/admin-service.ts:34` stores whatever arrives |
