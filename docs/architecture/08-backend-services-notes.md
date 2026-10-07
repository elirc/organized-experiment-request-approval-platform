# Backend Services Notes

Even though this is a Next.js app, we still want Node-style backend structure that resembles a real application backend.

Expected backend concerns:

- request lifecycle services
- workflow orchestration services
- authorization checks
- audit logging
- comments and notes handling
- attachment handling
- reporting/export services
- admin workflow configuration services

Service design goals:

- keep route handlers thin
- keep persistence access out of React components
- keep orchestration readable and testable
- make side effects explicit

## Chosen direction

Backend-style modules in this Next.js app include:

- auth/session helpers
- authorization/policy helpers
- request service
- workflow orchestration service
- dashboard and reporting service
- audit and notification service helpers
- mock persistence store

Why this is the best fit here:

- It gives the codebase the shape of a backend even though deployment stays simple.
- It teaches where orchestration belongs in a full-stack React app.
- It makes later replacement of the mock store with a real database much cleaner.

## Implemented files

- auth/session boundary: [`session.ts`](../../src/lib/auth/session.ts)
- authorization policies: [`policy.ts`](../../src/lib/auth/policy.ts)
- persistence layer: [`store.ts`](../../src/lib/data/store.ts)
- request orchestration: [`request-service.ts`](../../src/lib/services/request-service.ts)
- workflow runtime logic: [`workflow-service.ts`](../../src/lib/services/workflow-service.ts)
- admin services: [`admin-service.ts`](../../src/lib/services/admin-service.ts)
- reporting service: [`reporting-service.ts`](../../src/lib/services/reporting-service.ts)

## Route handler audit (all 11 files under `src/app/api`, verified)

"Thin" holds: the longest handler is 51 lines (`wc -l`). "Validate at the boundary" does not hold: no handler validates its input shape.

| Route | Auth call inside `try`? | Input handling | Error behaviour |
| --- | --- | --- | --- |
| `POST /api/requests` | yes (`route.ts:8`) | JSON cast to the service type (`:9`) | 400 with the message |
| `POST /api/requests/[id]/status` | yes (`:11`) | JSON cast; `action` is not checked (`:13-16`) | 400 for everything (F7) |
| `POST /api/requests/[id]/comments` | **no** (`:10`) | `visibility` string cast (`:14-16`); empty body allowed | Errors swallowed, then redirect (`:21-23`) |
| `POST /api/requests/[id]/reassign` | **no** (`:10`) | Any `assigneeId` | `finally { return redirect }` hides every error (`:16-20`) |
| `POST /api/requests/[id]/attachments` | **no try at all** | No size or type limits; `id` used in a filesystem path (`:26`) | The file is written before the authz check (F12) |
| `GET /api/attachments/[id]` | **no try at all** | — | Inline copy of the view policy (`:28-36`); a missing file on disk makes `fs.readFile` (`:43`) throw |
| `POST /api/admin/delegations` | **no try at all** | Dates and ids unchecked | The service throws for non-admins, with no handler to catch it |
| `POST /api/admin/workflow-rules/[id]` | yes (`:11`) | `{...payload, id}` spread straight into the service (`:15-18`) | 400 |
| `GET /api/reports/export` | **no try at all** | — | — |
| `POST /api/auth/login` | n/a | Any existing `userId` logs in (`:9-15`) | Unknown id redirects to `/login` |
| `POST /api/auth/logout` | n/a | — | Always clears the cookie |

## Service-layer contracts worth knowing

- **Services re-read the DB on every call.** There is no caching. `listRequests()` calls `getCurrentAssignment()` twice per visible request (`request-service.ts:119`, `:149`), and each call filters and sorts all approvals. That is fine at seed scale and O(requests × approvals) in general.
- **Admin services check permission before entering the queue** (`admin-service.ts:21-23`, `:72-74`). Request services check *inside* the queue, against the fresh clone. The second is more correct for decisions that depend on state.
- **`getWorkflowRules()` sorts `db.workflowRules` in place** (`admin-service.ts:17`). It does no harm, because the array came from a fresh `readDatabase()`.
- **`createDelegation()` stores whatever it receives** (`admin-service.ts:77-87`). There is no check that `endDate >= startDate`, that the ids exist, or that the delegate is not the delegator.
- **`updateWorkflowRule()` bumps `version`** (`:37`), but requests record only `workflowRuleId` (`src/lib/domain/types.ts:71`). Nothing ties an in-flight request to the version it was routed under. In practice, in-flight requests are unaffected anyway, because their approval rows were already materialized at submission.

## Exercise ladder: services

**Goal 1.** Add a `zod` schema for the status route without touching the service.
**Check:** parse `{ action: z.enum(["approve","reject","request_changes","resubmit"]), comment: z.string().max(…).optional() }` at `status/route.ts:13`. F7 disappears.

**Goal 2.** Make reassign report failures.
**Check:** replace `finally` with `catch` at `reassign/route.ts:16-20`, and redirect with an error query param.
