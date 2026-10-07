# Data Flow Notes

This file will explain how data moves through the system once the structure is chosen.

The target standard is:

1. UI collects or displays data
2. request is sent through a stable server boundary
3. application service orchestrates business rules
4. domain logic evaluates transitions and permissions
5. persistence layer saves state
6. audit and notification side effects are recorded
7. response is mapped back to UI-friendly data

Review heuristic:

- If business rules are happening only in React components, the boundary is wrong.
- If persistence code decides permissions, the boundary is wrong.
- If route files are hundreds of lines long, orchestration is likely in the wrong place.

## Chosen direction

This project uses a server-first modular monolith flow:

1. server-rendered pages load view models through service functions
2. focused client components handle rich form and action interactions where needed
3. route handlers receive mutations
4. application services validate, authorize, and orchestrate workflow behavior
5. the mock persistence layer reads and writes the local store
6. audit and notification side effects are created explicitly
7. pages re-render from the updated store

Why this is the best fit here:

- It mirrors how many real internal tools work while staying understandable for study.
- It keeps mutation boundaries explicit.
- It avoids a large global client-state system that would hide server concerns.

## Implemented files

- page loading: [`dashboard/page.tsx`](../../src/app/(app)/dashboard/page.tsx), [`requests/page.tsx`](../../src/app/(app)/requests/page.tsx)
- mutation boundary: [`api/requests/route.ts`](../../src/app/api/requests/route.ts), [`api/requests/[id]/status/route.ts`](../../src/app/api/requests/[id]/status/route.ts)
- orchestration: [`request-service.ts`](../../src/lib/services/request-service.ts)
- persistence: [`store.ts`](../../src/lib/data/store.ts)

## End-to-end trace: "Fiona approves a purchase" (verified line numbers)

1. **UI.** `src/components/request-action-panel.tsx:22-32` posts `{ action, comment }` as JSON to `/api/requests/<id>/status`.
2. **Route.** `src/app/api/requests/[id]/status/route.ts:11` resolves the user from the cookie. `:13-16` casts the body; there is no schema check. `:18-22` calls the service.
3. **Service.** `src/lib/services/request-service.ts:341-423`, traced step by step in `04-workflow-engine-notes.md`.
4. **Persistence.** `src/lib/data/store.ts:43-51` chains onto the in-process queue, re-reads the file, clones it, runs the mutation, and rewrites the file.
5. **Side effects.** The audit event (`src/lib/services/activity-service.ts:4-13`) and notifications (`:15-24`) are `unshift`ed into the same clone. They commit or vanish together with the state change. This is a genuine strength: you cannot get an approval without its audit row.
6. **Response.** `{ ok: true }` (`status/route.ts:24`), or `{ error }` with status 400 for *every* failure, including "not found" and "forbidden" (`:25-29`).
7. **Re-render.** The client calls `router.refresh()` (`request-action-panel.tsx:43`). The server page re-reads the file through `getRequestDetail()` (`request-service.ts:163-236`).

## Read path vs write path

| | Writes (`updateDatabase`) | Reads (`readDatabase`) |
| --- | --- | --- |
| Queued? | Yes, a module-level promise chain (`store.ts:7`, `:43-51`) | **No** (`store.ts:32-36`) |
| Isolation | Works on a deep clone (`:9-11`, `:47`) | Reads whatever bytes are on disk |
| Atomic on disk? | **No.** In-place `fs.writeFile` (`:50`) | — |
| Scope | One Node process | — |

**Consequences (Traced).** (a) A read that lands mid-write can throw in `JSON.parse` (`:35`). (b) Two server processes sharing one data directory would each keep their own queue, and the last writer wins. (c) Because reads are unqueued, a page can render state that is one write behind a mutation already in flight.

**What the queue does give you (Reproduced).** A copy of `updateDatabase` with the file swapped for an in-memory string showed that a failed mutation does not poison the queue. Output: `after failed write, next write landed: 1`. That is the fix the build journal describes, at `store.ts:44` (`.catch(() => undefined)`).

## Debugging scenarios: symptom to line

| Symptom | Where to look | Why |
| --- | --- | --- |
| The dashboard says I have a pending approval, but the request is Rejected | `src/lib/services/dashboard-service.ts:10-14`, `request-service.ts:425-441` | Reject leaves later rows `PENDING`, and the dashboard filters on approval status only (finding F5) |
| A tester clicked "Approve" in two tabs and the request skipped a step | `request-service.ts:379-382`, `policy.ts:48-50` | As ADMIN or SUPPORT, the second call approves the *next* row (F6) |
| Approving shows "No pending approval exists." | `request-service.ts:379-382`, `admin-service.ts:36` | The rule was saved with zero steps (F8) |
| A request with no assignee sits in review forever | same as above | `IN_REVIEW` is set even when no approval rows are created (`request-service.ts:308-319`) |
| The Reassign form does nothing and shows no error | `src/app/api/requests/[id]/reassign/route.ts:16-20` | `try { ... } finally { return redirect }` swallows every service error |
| A comment silently disappears | `src/app/api/requests/[id]/comments/route.ts:21-23` | The `catch` redirects without reporting the error |
| The page crashes with `Unexpected end of JSON input` | `store.ts:35`, `:50` | A read raced an in-place write |
| Marcus's approvals stopped going to Sam | `src/lib/services/workflow-service.ts:47-50`, `seed-data.ts:323-324` | The seeded delegation window has ended |
| The "Unread" badge never goes away | `src/app/(app)/layout.tsx:17` | No code ever sets `readAt` |
| An uploaded file is on disk but not listed on the request | `src/app/api/requests/[id]/attachments/route.ts:34-42` | The file was written before `attachFileMetadata()` threw (F12) |
