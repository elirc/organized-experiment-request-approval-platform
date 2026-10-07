# File Reading Order

Suggested reading sequence once implementation begins:

1. `docs/architecture/00-project-goals.md`
2. `docs/architecture/01-major-decisions-log.md`
3. `docs/architecture/03-domain-model-notes.md`
4. [`src/lib/services/request-service.ts`](../../src/lib/services/request-service.ts)
5. [`src/lib/services/workflow-service.ts`](../../src/lib/services/workflow-service.ts)
6. [`src/lib/auth/policy.ts`](../../src/lib/auth/policy.ts)
7. [`src/lib/data/store.ts`](../../src/lib/data/store.ts)
8. [`src/components/request-form.tsx`](../../src/components/request-form.tsx)
9. [`src/app/(app)/requests/[id]/page.tsx`](../../src/app/(app)/requests/[id]/page.tsx)
10. [`src/components/workflow-rule-editor.tsx`](../../src/components/workflow-rule-editor.tsx)
11. [`src/app/api/requests/[id]/status/route.ts`](../../src/app/api/requests/[id]/status/route.ts)
12. [`tests/service-layer.test.ts`](../../tests/service-layer.test.ts)
13. [`src/app/(app)/reports/page.tsx`](../../src/app/(app)/reports/page.tsx)

Why this order:

- Starting with pages or components first often hides the real architecture.
- In enterprise apps, the durable value usually sits in the business rules, not the view layer.

## What to look for at each stop (line ranges verified)

| # | File | Read | Look for |
| --- | --- | --- | --- |
| 4 | `request-service.ts` (600 lines) | `:238-339` `saveRequest`, then `:341-460` `actOnRequest` | Validation runs outside the write queue (`:244-246`); everything else runs inside one `updateDatabase` callback. The approve branch acts on `getCurrentAssignment()`, not on "the caller's row" (`:379-382`). |
| 5 | `workflow-service.ts` (159) | `:63-114` | How an assignee is chosen: `managerId`, else the first user in the role pool, else SUPPORT/ADMIN, then delegation. Ask: can this pick the requester? (Yes: F2.) |
| 6 | `policy.ts` (63) | all of it | 10 small functions. Compare `canTakeWorkflowAction()` (`:43-58`) with what `actOnRequest()` then does. |
| 7 | `store.ts` (55) | all of it | The queue (`:43-51`), the clone (`:47`), and the in-place write (`:50`). `readDatabase()` (`:32-36`) is outside the queue. |
| 8 | `request-form.tsx` (181) | `:41-70` | The form posts JSON and navigates. There is no client validation beyond `required` attributes. |
| 9 | `requests/[id]/page.tsx` (222) | `:19-25`, `:127-218` | What is shown is derived from `getRequestDetail()`. The Reassign panel condition is at `:189`. |
| 10 | `workflow-rule-editor.tsx` (191) | `:30-45`, `:119-170` | It edits steps in place and cannot add or remove them. |
| 11 | `status/route.ts` (31) | all of it | A "thin route": auth, cast, call, map errors to 400. |
| 12 | `service-layer.test.ts` (388) | `:38-55`, then any two tests | The isolated store trick (`RAP_DATA_DIRECTORY`). |
| 13 | `reports/page.tsx` (60) | all of it | Reporting is a read-only view over `getReportingData()`. |

**Add two stops the original list skipped:** `src/lib/auth/session.ts` (64 lines, so you see that the cookie is the user id) and `src/lib/data/seed-data.ts:13-71` (the 7 demo users and their roles). Every finding in `../architecture/README.md` is easier to follow once you know who Alice, Marcus, Fiona, Ian, Clara, Olivia and Sam are.

## Exercise ladder: reading

**Goal 1.** After stops 4-6, answer: who can approve `req-software-1` in the seed?
**Check:** Ian (the `PENDING` IT row `apr-2`, `seed-data.ts:183-194`), plus Olivia and Sam through the ADMIN/SUPPORT override (`policy.ts:48-50`).

**Goal 2.** After stop 7, answer: if `addComment()` throws, what is written?
**Check:** nothing. The mutation ran on a clone (`store.ts:47`), and the throw skips `writeFile` (`:50`).

**Goal 3.** After stop 12, find the test that would catch a regression in queue recovery.
**Check:** only indirectly the comments test at `tests/service-layer.test.ts:252`. Its first call throws inside the queue, and its second call must still succeed.
