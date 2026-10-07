# Future Extension Risks

This file tracks places where today's decisions could create future friction.

Known areas to watch:

- request-type-specific fields may become awkward if we choose an inflexible data model
- approval routing may outgrow a simplistic linear-step design
- hidden permission logic can make support and admin work unsafe
- tightly coupling audit logging to UI-triggered actions can create blind spots
- weak module boundaries can make new request types expensive to add
- export/reporting features can become performance problems if built directly on UI query paths

The goal is not to design for every future possibility today. The goal is to make tradeoffs visible so the team knows what it is buying.

## Risks accepted by current choices

- The mock file-backed store is good for learning but not for concurrency-heavy production usage.
- The sequential workflow engine is extensible, but true parallel approvals would still require additional runtime modeling.
- Local filesystem attachments are appropriate for the study app, but object storage would be a better production fit.
- Synchronous notification creation is easy to understand, but queue-backed delivery would be safer once integrations grow.
- Flexible `formData` is powerful, but reporting on request-type-specific fields would need more deliberate modeling if analytics become central.


## Risks that have already materialized (verified)

The list above is written in the future tense. Several of these risks are present today. Finding numbers refer to `README.md`.

| Risk named above | Concrete instance today | Evidence |
| --- | --- | --- |
| Hidden permission logic makes admin work unsafe | ADMIN/SUPPORT can approve their own requests; reassignment can hand a request to its requester | F3, F4; `src/lib/auth/policy.ts:48-50`, `src/lib/services/request-service.ts:559-571` |
| Approval routing outgrows a linear design | Role pools always choose the *first* user with the role (`src/lib/services/workflow-service.ts:71`). There is no load balancing, no exclusion of the requester, and no "any of N" | F2 |
| The file store is not for concurrency-heavy use | Unqueued reads, in-place writes, per-process queue | F13; `src/lib/data/store.ts:32-55` |
| Local attachments | Files written before the authz check; no size or type limits | F12 |
| Audit tied to UI-triggered actions | Not observed. Audit events are created in services, inside the same write as the change (`src/lib/services/activity-service.ts:4-13`) | — |
| Export on UI query paths | `buildRequestExportCsv()` reads the whole DB and runs `canViewRequest()` per request (`src/lib/services/reporting-service.ts:39-57`). Fine at seed scale | — |

## Risks not on the list above

- **Time-dependent behaviour without an injectable clock.** Delegation activity (`workflow-service.ts:47-50`), SLA due dates (`:116-119`) and overdue flags (`src/lib/utils/format.ts`) all read the real clock. Two tests are already broken by it (F14).
- **Rule edits are unvalidated.** Any `steps` array or `slaHours` value is accepted (`src/lib/services/admin-service.ts:35-36`). A zero-step rule strands every new request of that type (F8).
- **Status and assignments can drift apart.** Terminal request states can still own `PENDING` rows (F5). Any future feature that trusts approval rows alone (reminders, escalations) will act on dead requests.
- **Unused dependencies.** `prisma`, `@prisma/client`, `zod`, `react-hook-form`, `@hookform/resolvers`, `date-fns`, `clsx` and `lucide-react` are in `package.json`, but no file under `src/` imports them. They suggest a migration path (Prisma) and a validation layer (`zod`) that do not exist yet.
