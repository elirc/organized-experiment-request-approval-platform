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

- application shell: [`app-shell.tsx`](/c:/Users/Owner/Desktop/z1/src/components/app-shell.tsx)
- request list and filters: [`requests/page.tsx`](/c:/Users/Owner/Desktop/z1/src/app/(app)/requests/page.tsx), [`request-table.tsx`](/c:/Users/Owner/Desktop/z1/src/components/request-table.tsx)
- request builder: [`request-form.tsx`](/c:/Users/Owner/Desktop/z1/src/components/request-form.tsx)
- request detail workflow actions: [`request-action-panel.tsx`](/c:/Users/Owner/Desktop/z1/src/components/request-action-panel.tsx)
- admin config UI: [`workflow-rule-editor.tsx`](/c:/Users/Owner/Desktop/z1/src/components/workflow-rule-editor.tsx)
