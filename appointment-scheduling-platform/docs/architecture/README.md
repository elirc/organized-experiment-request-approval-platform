# Architecture Documentation

> **Status note (added in a later doc review):** the `appointment-scheduling-platform/` folder holds only these 10 Markdown planning files for a separate Appointment Scheduling Platform. It has no source code, no `package.json`, and no tests. Nothing under `src/` or `tests/` in this repository mentions appointments, bookings, or slots. The scheduling services, slot generation, booking flows, policy modules, and auth helpers described here are **not in this repository**. Read this file as a design proposal: the folder's own build journal (Stage 0) says these docs were scaffolded "before implementation". The code in this repository is the Request & Approval Platform, documented in the top-level `docs/` folder.

This folder records the important technical decisions for the Appointment Scheduling Platform as they are made.

The project is intentionally being built as both:

- a realistic startup/SMB scheduling SaaS
- a study artifact for architecture, maintainability, and review practice

Core stack constraints:

- TypeScript
- React
- Next.js App Router
- modern full-stack patterns
- clear separation between UI, scheduling logic, persistence, and authorization

How to use these docs:

- Read [01-major-decisions-log.md](01-major-decisions-log.md) to see what was chosen and why.
- Read [02-options-considered.md](02-options-considered.md) to study realistic alternatives and tradeoffs.
- Read the domain, scheduling, and auth notes to understand how the final codebase is shaped.

Decision rule for this project:

- Major architecture choices are presented before implementation proceeds.
- The chosen option is documented immediately after selection.
- Rejected options stay documented so the tradeoffs remain visible later.

