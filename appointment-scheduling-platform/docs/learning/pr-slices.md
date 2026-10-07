# PR Slices

> **Status note (added in a later doc review):** the `appointment-scheduling-platform/` folder holds only these 10 Markdown planning files for a separate Appointment Scheduling Platform. It has no source code, no `package.json`, and no tests. Nothing under `src/` or `tests/` in this repository mentions appointments, bookings, or slots. The scheduling services, slot generation, booking flows, policy modules, and auth helpers described here are **not in this repository**. Read this file as a design proposal: the folder's own build journal (Stage 0) says these docs were scaffolded "before implementation". The code in this repository is the Request & Approval Platform, documented in the top-level `docs/` folder.

This file tracks the intended PR-like slices so the scheduling app stays reviewable.

## Slice 1: Documentation foundation and architecture framing

Purpose:

- establish the decision-making process
- capture the first architecture options
- create the study trail before implementation begins

Files touched:

- `docs/architecture/README.md`
- `docs/architecture/01-major-decisions-log.md`
- `docs/architecture/02-options-considered.md`
- `docs/architecture/03-domain-model-notes.md`
- `docs/architecture/04-scheduling-engine-notes.md`
- `docs/architecture/05-auth-and-permissions-notes.md`
- `docs/learning/build-journal.md`
- `docs/learning/pr-slices.md`
- `docs/learning/file-reading-order.md`

Suggested review focus:

- do the options feel realistic?
- are the tradeoffs explicit?
- is the project clearly scoped as a production-style scheduling SaaS?

