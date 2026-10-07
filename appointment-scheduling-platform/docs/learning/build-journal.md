# Build Journal

> **Status note (added in a later doc review):** the `appointment-scheduling-platform/` folder holds only these 10 Markdown planning files for a separate Appointment Scheduling Platform. It has no source code, no `package.json`, and no tests. Nothing under `src/` or `tests/` in this repository mentions appointments, bookings, or slots. The scheduling services, slot generation, booking flows, policy modules, and auth helpers described here are **not in this repository**. Read this file as a design proposal: the folder's own build journal (Stage 0) says these docs were scaffolded "before implementation". The code in this repository is the Request & Approval Platform, documented in the top-level `docs/` folder.

## 2026-04-01 - Stage 0: Scheduling app foundation and decision framing

What we are doing:

- creating a new isolated folder for the appointment scheduling platform
- scaffolding architecture and learning docs before implementation
- recording the first major architecture options before code is written

Why this matters:

- it keeps this app separate from the request/approval project
- it makes the codebase easier to study later
- it ensures the scheduling platform starts from clear architectural intent instead of ad hoc UI-first coding

What to study later:

- compare the chosen app structure against the rejected options
- watch how scheduling concerns are kept out of UI code

## 2026-04-01 - Stage 1: Overall architecture chosen

Decision:

- use a Next.js modular monolith with explicit application services and route-handler mutation boundaries

Why we chose it:

- scheduling rules are core business logic and need a stable home
- it keeps deployment simple while still giving us strong internal boundaries
- it will produce a better study codebase because the important logic stays out of UI files

Files updated:

- `docs/architecture/01-major-decisions-log.md`
- `docs/architecture/04-scheduling-engine-notes.md`
- `docs/learning/build-journal.md`

What to study later:

- how slot generation, availability checks, and booking validation stay outside React components
- how route handlers stay thin and delegate orchestration to services

## 2026-04-01 - Stage 2: Auth and permissions choice

Decision:

- use session-cookie auth with a pluggable identity boundary and local demo identities for development

Why we chose it:

- it is the best balance between realism and practicality
- it keeps the app runnable without external setup
- it preserves the right architectural separation between identity and permissions

Files updated:

- `docs/architecture/01-major-decisions-log.md`
- `docs/architecture/05-auth-and-permissions-notes.md`
- `docs/architecture/06-auth-decision-justification.md`
- `docs/learning/build-journal.md`

What to study later:

- how role checks and booking-context checks should remain separate
- how a replaceable auth boundary prevents the scheduling domain from depending on a specific provider
