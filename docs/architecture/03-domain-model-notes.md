# Domain Model Notes

This file captures the evolving domain language and entity boundaries.

Initial candidate entities:

- User
- Role
- Request
- RequestType
- RequestStatus
- WorkflowRule
- ApprovalStep
- ApprovalAssignment
- Comment
- Attachment
- AuditEvent
- DelegationRule
- Notification
- SLAStatus
- ExportJob

Early modeling principles:

- Keep workflow configuration separate from individual request instances.
- Treat audit history as append-only event records, not mutable status notes.
- Separate request status from approval assignment status so the system can represent richer real-world states.
- Avoid encoding too much behavior directly into enums before we understand the approval engine design.

Open questions:

- Should request-type-specific fields live in a flexible schema, separate typed tables, or a hybrid model?
- How should parallel approvals and delegated approvals be represented?
- What is the right boundary between workflow rule definitions and runtime approval assignments?

## Chosen direction

We are using a hybrid model:

- explicit top-level entities for stable concepts such as `Request`, `WorkflowRule`, `ApprovalAssignment`, `Comment`, `Attachment`, `AuditEvent`, `DelegationRule`, and `Notification`
- flexible `formData` payloads for request-type-specific fields

Why this is the best fit here:

- The stable workflow concepts deserve first-class structure because reporting, permissions, audit history, and routing all depend on them.
- The request-type-specific fields are the part most likely to change as we add new request types or refine forms.
- Locking every request type into hard relational schema too early would create churn without teaching better architecture.

What a junior engineer might miss:

- If everything is stored in one generic blob, reporting and authorization become vague and brittle.
- If everything is deeply normalized too early, the team burns time migrating schemas for fields that are still evolving.

What a stronger engineer notices:

- The durable business concepts are not the same as the volatile form fields.
- Modeling those layers differently is often a better design than forcing one modeling strategy onto all data.


## Candidate entities vs what exists (verified in `src/lib/domain/types.ts`)

| Candidate entity | In code? | Where |
| --- | --- | --- |
| User | yes | `interface User`, `types.ts:34-42`. Roles are an array, so one person can be EMPLOYEE + FINANCE. |
| Role | as a string union only | `UserRole`, `:1-8`. There is no role table. |
| Request | yes | `RequestRecord`, `:63-80` |
| RequestType | as a union plus config | `RequestTypeKey`, `:10-14`; field definitions in `src/lib/config/request-types.ts` |
| RequestStatus | union | `:16-21` |
| WorkflowRule | yes | `:51-61` |
| ApprovalStep | as `WorkflowStepDefinition` | `:44-49` |
| ApprovalAssignment | yes | `:82-98` |
| Comment, Attachment, AuditEvent, DelegationRule, Notification | yes | `:100-150` |
| SLAStatus | **no.** It is derived on the fly by `isPastDue(dueAt)` | `src/lib/utils/format.ts` |
| ExportJob | **no.** CSV is built synchronously per request | `src/lib/services/reporting-service.ts:39-57` |

The whole database is one object, `MockDatabase` (`types.ts:152-166`): nine top-level arrays plus `meta`. There are no foreign-key checks. `getUserOrThrow()` (`src/lib/services/request-service.ts:64-69`) is the nearest thing, and it throws at read time if a referenced user is missing.

## Are the modeling principles honoured?

| Principle (above) | Verdict | Evidence |
| --- | --- | --- |
| Keep workflow configuration separate from request instances | **Yes.** Rules are copied into `ApprovalAssignment` rows at submission | `src/lib/services/workflow-service.ts:90-114` |
| Audit history as append-only events | **Yes in practice.** Only `appendAuditEvent()` writes to `auditEvents`, and it only `unshift`s | `src/lib/services/activity-service.ts:4-13` |
| Separate request status from assignment status | **Yes**, and it is a real strength. But the two can disagree: a `REJECTED` request can own a `PENDING` row (finding F5 in `README.md`) | `request-service.ts:425-441` |
| Avoid encoding too much behaviour in enums | Mixed. `SKIPPED` is declared but unused (`types.ts:29`). `currentStepIndex` is written but never read | `grep -rn currentStepIndex src` |

## Flexible `formData` in practice

`formData` is `Record<string, string>` (`types.ts:73`). Numbers (`amount`) and dates (`neededBy`, `startDate`) are stored as strings. Only `PURCHASE.amount` is type-checked, at submit time only (`request-service.ts:94-100`). Drafts accept anything. Unknown keys are never stripped. `normalizeFormData()` (`:71-75`) trims values but keeps every key the client sends. Reporting never reads `formData` (`reporting-service.ts:16-57`), so the "reporting on type-specific fields" risk in `10-future-extension-risks.md` has not been exercised yet.

## Exercise ladder: domain model

**Goal 1.** From `types.ts` alone, name the two fields that let one approval row express delegation.
**Check:** `originalAssigneeId` and `assignedToUserId` (`types.ts:89-90`).

**Goal 2.** Find the model state that should be impossible but is reachable.
**Check:** a request with status `REJECTED` or `CHANGES_REQUESTED` that still has `PENDING` approval rows (F5).
