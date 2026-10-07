# Workflow Engine Notes

The workflow engine is one of the most important parts of this system because it determines how requests move through review and approval.

Capabilities we expect:

- route requests differently based on request type
- support manager, finance, IT, and compliance involvement
- allow rejections and change requests
- support reassignment and delegation
- surface overdue and SLA state
- leave room for future conditional and parallel approval behavior

Design caution:

- Avoid baking workflow rules directly into UI code.
- Avoid mixing rule configuration with runtime execution state.
- Avoid simplistic "status only" designs that cannot answer who currently owns work and why.

Pending architecture work:

- decide how workflow definitions are represented
- decide how runtime assignments are created and advanced
- decide where approval transition rules live

## Chosen direction

We are implementing a configuration-driven sequential workflow engine with two distinct layers:

1. workflow definitions
2. runtime approval assignments

Workflow definitions describe:

- the request type they apply to
- the ordered approval steps
- which role or assignee source each step uses
- SLA expectations

Runtime assignments describe:

- the concrete assignee for a specific request step
- whether that step is pending, approved, rejected, reassigned, or change-requested
- when it was acted on
- who originally owned it and who owns it now

Why this is the best fit here:

- It keeps workflow configuration separate from runtime history.
- It makes audit logs and request timelines understandable.
- It avoids the common anti-pattern where a request only has a single status and no real record of who did what.

What a junior engineer might miss:

- A `Request.status` field is not enough to explain workflow behavior.
- Teams often need to answer operational questions like "who is waiting on this?" and "why is it overdue?"

What a stronger engineer notices:

- Approval systems are really state transition systems plus assignment systems.
- Separating those concerns early makes delegation, reassignment, SLA tracking, and future parallelism much easier to add.

## Implemented files

- [`workflow-service.ts`](../../src/lib/services/workflow-service.ts)
- [`request-service.ts`](../../src/lib/services/request-service.ts)
- [`page.tsx`](../../src/app/(app)/requests/[id]/page.tsx)
- [`workflow-rule-editor.tsx`](../../src/components/workflow-rule-editor.tsx)

## Line-numbered traces of the engine (verified against the source)

**Transaction boundary.** Every mutation below runs inside one `updateDatabase(async (db) => ...)` callback (`src/lib/data/store.ts:38-55`). The callback gets a deep clone of the whole JSON file (`:47`). If it throws, the clone is discarded and nothing is written. If it returns, the whole clone replaces the file in one `fs.writeFile` (`:50`). So "what is left behind on failure" has two answers. A thrown error leaves nothing. A crash *during* `writeFile` can leave a truncated file, because the write is in place, not write-temp-then-rename.

### Trace 1: submit (`saveRequest`, `intent: "submit"`)

1. `request-service.ts:242`: `normalizeFormData()` trims every value.
2. `:244-246`: `validateRequestFields()` runs **before** the write queue, so a validation error never touches the file. The rules are: title required, each `required` field non-empty, `PURCHASE.amount` finite and > 0 (`:77-101`).
3. `:248`: enter `updateDatabase`.
4. `:250-264`: if `requestId` matches an existing request, `canEditRequest()` must pass (requester, and status `DRAFT` or `CHANGES_REQUESTED`). If `requestId` is given but **not found**, the code silently falls into the create branch (`:265-289`) and makes a new request.
5. `:306-314`: look up the active rule, set `IN_REVIEW`, `currentStepIndex = 0` (or `null` for a zero-step rule, see finding F8 in `README.md`), and set `dueAt = now + slaHours` (`workflow-service.ts:116-119`).
6. `:316-319`: drop this request's `PENDING` rows, keep its other rows, then push one fresh `PENDING` row per step (`workflow-service.ts:90-114`).
7. `:321-335`: audit `REQUEST_SUBMITTED`, notify the requester, notify the current assignee.

Failure leftovers: none. A throw anywhere in steps 4-7 (for example `No active workflow rule for PURCHASE` from `workflow-service.ts:27-29`) discards the clone.

### Trace 2: approve (`actOnRequest`, `action: "approve"`)

1. `request-service.ts:343-346`: load the request.
2. `:375-377`: `canTakeWorkflowAction()` checks `IN_REVIEW`, then ADMIN/SUPPORT, then *any* `PENDING` row for this user (`policy.ts:43-58`).
3. `:379-382`: `approval = getCurrentAssignment()`, the lowest-sequence `PENDING` row. **Nothing checks that it is the caller's row** (finding F1).
4. `:385-388`: stamp `actedAt`, `actedByUserId`, `comment`.
5. `:391-405`: mark it `APPROVED`. If any row with a higher sequence exists, in **any** status, stay `IN_REVIEW`. Otherwise `applyTerminalStatus("APPROVED")` (`workflow-service.ts:147-158`).
6. `:407-421`: audit `STEP_APPROVED`, notify the requester, notify the next assignee.

`currentStepIndex` is written (`:392`) but no code reads it to decide anything. The real cursor is "lowest `PENDING` sequence".

### Trace 3: reject and request changes

`:425-441` (reject) and `:444-458` (everything else) update only the current row, then call `applyTerminalStatus`. Later `PENDING` rows are **not** cancelled (finding F5). There is no `SKIPPED` write anywhere, even though the status exists (`src/lib/domain/types.ts:29`).

### Trace 4: resubmit

`:348-373`: allowed only when `canEditRequest()` passes and the status is `CHANGES_REQUESTED`. **All** approval rows for the request are deleted (`:360`) and rebuilt for the requester (`:361-363`). This differs from the form path in Trace 1, step 6 (finding F9).

### Trace 5: reassign

`:546-578`: the caller must be ADMIN or SUPPORT (`policy.ts:23-25`). The current row becomes `REASSIGNED`, and a copy is pushed as `PENDING` with `originalAssigneeId = assignedToUserId = newAssignee`. Neither the request status nor the new assignee's identity is checked (findings F4 and F5).

## State machine as implemented

| From | Action | To | Who may trigger (code) |
| --- | --- | --- | --- |
| (none) / `DRAFT` / `CHANGES_REQUESTED` | save draft | `DRAFT` | the requester (`policy.ts:27-29`) |
| (none) / `DRAFT` / `CHANGES_REQUESTED` | submit | `IN_REVIEW` | the requester |
| `IN_REVIEW` | approve (not the last row) | `IN_REVIEW` | ADMIN, SUPPORT, or anyone with any `PENDING` row |
| `IN_REVIEW` | approve (last row) | `APPROVED` | same |
| `IN_REVIEW` | reject | `REJECTED` | same |
| `IN_REVIEW` | any other action string | `CHANGES_REQUESTED` | same |
| `CHANGES_REQUESTED` | resubmit | `IN_REVIEW` | the requester |
| `APPROVED`, `REJECTED` | anything | (no transition; terminal) | — |

Saving a `CHANGES_REQUESTED` request as a draft moves it back to `DRAFT` (`request-service.ts:292-294`). Any surviving `PENDING` rows stay in place.

## Exercise ladder: the engine

**Goal 1.** Using only `workflow-service.ts:63-88`, predict who gets each step when Alice submits a purchase today.
**Check:** `Manager review -> user-marcus` (her `managerId`; the seeded delegation to Sam ended 2026-04-02) and `Finance approval -> user-fiona` (the first FINANCE user).

**Goal 2.** Copy `canTakeWorkflowAction()` and `getCurrentAssignment()` into a scratch `.mjs`. Show that Ian can approve the manager step.
**Check:** the first Approve marks `Manager review` `APPROVED` with `actedByUserId: "user-ian"`, which matches finding F1.

**Goal 3.** Write the one-line guard that fixes F1.
**Check:** after loading `approval` at `request-service.ts:379-382`, require `hasAnyRole(user, ["ADMIN","SUPPORT"]) || approval.assignedToUserId === user.id || approval.originalAssigneeId === user.id`. Then decide separately whether ADMIN/SUPPORT should keep the override at all (F3).

**Goal 4.** Make reject cancel the remaining steps.
**Check:** in the reject and changes branches, mark every other `PENDING` row of the request as `SKIPPED`. The dashboard list (`dashboard-service.ts:10-14`) then drops them without any change of its own.
