# Testing Strategy Notes

This file will evolve as we choose the testing approach.

Initial testing goals:

- protect core business workflows, not just render snapshots
- make approval routing behavior safe to change
- make authorization rules reviewable and testable
- keep tests aligned with likely regression risks

Initial testing layers to consider later:

- unit tests for pure workflow and permission logic
- integration tests for application services and persistence
- UI tests for critical request flows
- end-to-end tests for core happy paths and key failures

## Chosen direction

We are optimizing the architecture for testability first:

- pure policy and workflow logic is isolated from UI
- request orchestration lives in service modules
- persistence is abstracted behind store helpers

Why this matters:

- A strong engineer does not wait until the end to "add testability."
- The easiest tests to maintain usually come from good boundaries, not from adding a framework later.

Current tradeoff:

- We are prioritizing implementation breadth and teaching value over a large installed test stack in the first pass.
- The code is intentionally shaped so lightweight service tests can be added without re-architecting.

## Implemented testing approach

We are using a lightweight service-first test setup:

- Node's built-in test runner
- TypeScript execution through `tsx`
- isolated temporary mock-data directories so tests do not mutate the working app data

Why this is a good fit:

- it keeps the setup small
- it exercises the highest-value logic first
- it reinforces the lesson that good architecture makes testing easier

Initial test focus:

- authorization policy behavior
- workflow assignment generation
- request submission and approval transitions
- comment permissions and audit side effects
- admin workflow configuration and delegation permissions
- reporting visibility and export behavior

Implemented files:

- [`service-layer.test.ts`](../../tests/service-layer.test.ts)
- [`store.ts`](../../src/lib/data/store.ts)

Important finding from the test suite:

- a failed write originally left the mock persistence write queue in a rejected state
- that would have caused later mutations to fail for the wrong reason
- the fix was made in [`store.ts`](../../src/lib/data/store.ts), not in the tests, because queue recovery belongs at the persistence boundary

## Counted test inventory

`npm test` runs `tsx --test tests/*.test.ts` (`package.json`). There is one test file. It contains **11** `serialTest(...)` cases (`grep -n "^serialTest(" tests/service-layer.test.ts`) and **66** `assert.` call sites (`grep -c "assert\." ...`). Each case runs against a fresh temp directory through `RAP_DATA_DIRECTORY` (`tests/service-layer.test.ts:38-55`), so the seed is re-created every time.

| Line | Test | What it really pins down | Date-sensitive? |
| --- | --- | --- | --- |
| 57 | policy helpers enforce visibility, editability, and action ownership | 6 policy outcomes on seed data | no |
| 77 | workflow assignment generation respects delegation and role pools | Manager step goes to Sam via delegation; finance goes to Fiona | **yes**: `:91` expects `user-sam` |
| 97 | submitting a request creates runtime approvals and notifications | 2 rows created; Sam is notified | **yes**: `:124` expects a notification to `user-sam` |
| 135 | approving the last pending step completes the request | Ian approves `req-software-1` | no |
| 162 | resubmitting a changes-requested request rebuilds fresh assignments | 2 fresh `PENDING` rows; old rows deleted | no (Marcus has no manager, so the fallback picks Sam) |
| 188 | saving an invalid submitted purchase request fails validation | `amount: "-10"` is rejected | no |
| 212 | reassigning the current approval leaves an audit trail and a fresh pending assignment | REASSIGNED row, new PENDING row, notification, audit | no |
| 252 | internal comments are restricted and requester-visible comments are audited | Alice cannot *write* INTERNAL; Ian's comment is audited | no |
| 287 | admin workflow rule updates increment versions and emit audit events | version + 1, audit row; Alice is refused | no |
| 324 | delegation creation and audit access respect admin-style permissions | Olivia can create; Alice cannot; Clara can read audit | no |
| 366 | reporting data and CSV export only include requests visible to the current user | Alice vs Fiona totals and CSV rows | no |

**The two date-sensitive tests should now fail (finding F14 in `README.md`).** The delegation window is checked against the real clock (`src/lib/services/workflow-service.ts:47-50`), and the seeded window ended on 2026-04-02 (`src/lib/data/seed-data.ts:323-324`). The logic was reproduced in Node. The suite itself was not run in this review because `node_modules` is not present. The fix is to inject "today" or to build the delegation dates relative to `Date.now()` in the test.

**Where the "queue poisoning" bug was caught.** The journal says a test exposed it. The only test that triggers a *rejected mutation inside* `updateDatabase` and then writes again is the comments test (`:252`). `addComment(alice, ..., "INTERNAL")` throws inside the queue (`src/lib/services/request-service.ts:478-480`), and then `addComment(ian, ...)` must still succeed. The other rejections (`saveRequest` validation at `request-service.ts:244-246`, `createDelegation` and `getWorkflowRules` permission checks) throw *before* entering the queue. There is no test dedicated to the queue itself.

## What is not tested (gaps that line up with the findings)

| Untested behaviour | Finding |
| --- | --- |
| Approver of step 2 acting while step 1 is current | F1 |
| A requester holding the pool role for their own request | F2 |
| ADMIN or SUPPORT approving their own request | F3 |
| Reassigning to the requester | F4 |
| Rows left `PENDING` after reject | F5 |
| Repeated approve calls | F6 |
| Unknown `action` values | F7 |
| Zero-step rules | F8 |
| Requester reading internal notes (only *writing* is tested) | F11 |
| Any route handler, upload, or download | F10, F12 |
| Any React component | — |

## Reproduction scripts used for these docs

For each Reproduced finding, the relevant functions were copied by hand from `policy.ts`, `workflow-service.ts`, `request-service.ts` (the approve, reject and reassign bodies), `store.ts` (the queue) and `reporting-service.ts` (`toCsv`) into a scratch `.mjs` and run with `node --test`. The result was 10 scratch tests, all passing, which *confirms the bugs*. Sample output lines are quoted in `README.md`. One more output, for CSV export: `toCsv: "=HYPERLINK(""http://x"")","a,b"`. Quotes and commas are escaped correctly. Cells starting with `=`, `+`, `-` or `@` are not neutralized, so a request title such as `=HYPERLINK(...)` reaches the spreadsheet unchanged. Whether a given spreadsheet program evaluates it was not tested.

## Exercise ladder: tests

**Goal 1.** Count the tests yourself.
**Check:** 11 `serialTest` calls, at lines 57, 77, 97, 135, 162, 188, 212, 252, 287, 324 and 366.

**Goal 2.** Make test 77 clock-independent.
**Check:** before building assignments, write a delegation whose `startDate`/`endDate` bracket `new Date().toISOString().slice(0, 10)` into the isolated store, or extract `isDelegationActive(start, end, today)` with an injectable `today`.

**Goal 3.** Write the regression test for F1.
**Check:** submit as Alice (software access), then call `actOnRequest(ian, { action: "approve" })` and `assert.rejects` it. That test fails against today's code.
