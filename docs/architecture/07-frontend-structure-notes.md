# Frontend Structure Notes

The frontend will likely need:

- authenticated application shell
- dashboard views
- request list pages
- request creation flows
- request details pages
- admin configuration pages
- shared tables, filters, badges, and timeline UI

Initial structure goals:

- keep domain-specific UI grouped by feature
- keep design-system-level components reusable
- avoid letting form logic become the place where business workflow decisions live
- keep page-level composition separate from lower-level reusable components

Questions to answer later:

- how much of the UI should be server-rendered versus client-interactive
- what state belongs in URL params, server queries, or client state
- how dynamic request-type forms should be modeled

## Chosen direction

Frontend structure:

- App Router pages compose feature views
- server components load page data
- client components are used for interactive request forms, workflow actions, and admin editing surfaces
- filter and search state live in the URL where possible
- shared components handle consistent badges, layouts, tables, and timeline rendering

Why this is the best fit here:

- Enterprise list/filter pages benefit from shareable URL state.
- Rich forms and action panels need interactivity, but not every page needs to become a client-rendered app shell.
- This keeps the React tree easier to reason about.

## Implemented files

- application shell: [`app-shell.tsx`](../../src/components/app-shell.tsx)
- request list and filters: [`requests/page.tsx`](../../src/app/(app)/requests/page.tsx), [`request-table.tsx`](../../src/components/request-table.tsx)
- request builder: [`request-form.tsx`](../../src/components/request-form.tsx)
- request detail workflow actions: [`request-action-panel.tsx`](../../src/components/request-action-panel.tsx)
- admin config UI: [`workflow-rule-editor.tsx`](../../src/components/workflow-rule-editor.tsx)

## Verified inventory

Exactly three files carry `"use client"`: `src/components/request-action-panel.tsx`, `src/components/request-form.tsx` and `src/components/workflow-rule-editor.tsx` (`grep -rln '"use client"' src`). Every page under `src/app/(app)/` is a server component that awaits a service function. The claim in "Chosen direction" holds.

| Surface | Mutation transport | Notes from the code |
| --- | --- | --- |
| Request form | `fetch("/api/requests")` with JSON (`request-form.tsx:45`) | Then `router.push` + `router.refresh` (`:68-69`). `react-hook-form` and `zod` are in `package.json` but not imported anywhere. |
| Action panel | `fetch(".../status")` with JSON (`request-action-panel.tsx:26-32`) | Buttons disable while busy (`:75`, `:86`, `:94`, `:102`). There is no `try/finally`, so a network error that makes `fetch` throw leaves every button disabled until reload. |
| Comments, upload, reassign, delegations, login, logout | Plain HTML `<form method="post">`, followed by a redirect | No client JS. Errors are mostly invisible to the user (see `08-backend-services-notes.md`). |
| Rule editor | `fetch` POST with JSON (`workflow-rule-editor.tsx:32`) | Can edit existing steps (`:119-165`) but cannot add or remove them. `slaHours` accepts 0 (`:96`), which makes every new request overdue on submission. |
| Request list filters | URL search params (`src/app/(app)/requests/page.tsx:9-14`) | Shareable, as intended. |

## The UI is not a security boundary here (Traced)

- The reassign `<select>` lists `availableAssignees`, which leaves out the requester (`request-service.ts:234`, `requests/[id]/page.tsx:200-205`). The service still accepts the requester (finding F4).
- The Visibility `<select>` hides "Internal note" from users without the permission (`page.tsx:146-149`). That one *is* backed by the service (`request-service.ts:478-480`), so a forged form post is refused.
- The Reassign panel appears whenever a `PENDING` row exists (`page.tsx:189`), including on rejected requests (F5).

## Exercise ladder: frontend

**Goal 1.** Find every place the browser can change server state.
**Check:** 3 `fetch` call sites (request form, action panel, rule editor) plus the HTML forms on the detail page (comments, attachments, reassign), the delegations page, and login/logout.

**Goal 2.** Make the action panel recover from a network error.
**Check:** wrap `request-action-panel.tsx:26-44` in `try { ... } finally { setBusyAction(null) }`.
