# Major Decisions Log

| Date | Stage | Status | Decision | Why it matters | Notes |
| --- | --- | --- | --- | --- | --- |
| 2026-04-01 | Overall architecture / app structure | Chosen | Next.js modular monolith with route-handler mutations and explicit application services | This creates strong boundaries for scheduling logic, booking orchestration, authorization, and future reporting without the overhead of split services. | Chosen from the options in [02-options-considered.md](/c:/Users/Owner/Desktop/z1/appointment-scheduling-platform/docs/architecture/02-options-considered.md) |
| 2026-04-01 | Auth and permissions strategy | Chosen | Session-cookie auth with a pluggable identity boundary and local demo identities for development | This keeps the project runnable and study-friendly while preserving the correct architectural separation between identity resolution and authorization policy checks. | Detailed justification recorded in [06-auth-decision-justification.md](/c:/Users/Owner/Desktop/z1/appointment-scheduling-platform/docs/architecture/06-auth-decision-justification.md) |
