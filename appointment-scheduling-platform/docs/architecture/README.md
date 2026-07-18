# Architecture Documentation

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

- Read [01-major-decisions-log.md](/c:/Users/Owner/Desktop/z1/appointment-scheduling-platform/docs/architecture/01-major-decisions-log.md) to see what was chosen and why.
- Read [02-options-considered.md](/c:/Users/Owner/Desktop/z1/appointment-scheduling-platform/docs/architecture/02-options-considered.md) to study realistic alternatives and tradeoffs.
- Read the domain, scheduling, and auth notes to understand how the final codebase is shaped.

Decision rule for this project:

- Major architecture choices are presented before implementation proceeds.
- The chosen option is documented immediately after selection.
- Rejected options stay documented so the tradeoffs remain visible later.

