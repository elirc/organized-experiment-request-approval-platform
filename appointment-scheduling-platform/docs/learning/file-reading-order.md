# File Reading Order

> **Status note (added in a later doc review):** the `appointment-scheduling-platform/` folder holds only these 10 Markdown planning files for a separate Appointment Scheduling Platform. It has no source code, no `package.json`, and no tests. Nothing under `src/` or `tests/` in this repository mentions appointments, bookings, or slots. The scheduling services, slot generation, booking flows, policy modules, and auth helpers described here are **not in this repository**. Read this file as a design proposal: the folder's own build journal (Stage 0) says these docs were scaffolded "before implementation". The code in this repository is the Request & Approval Platform, documented in the top-level `docs/` folder.

Suggested reading sequence once implementation begins:

1. `docs/architecture/01-major-decisions-log.md`
2. `docs/architecture/03-domain-model-notes.md`
3. `docs/architecture/04-scheduling-engine-notes.md`
4. the scheduling service and slot-generation modules
5. booking and rescheduling services
6. authorization modules
7. persistence layer
8. booking UI and schedule views
9. admin settings modules

Why this order:

- In scheduling systems, the long-term complexity sits in rules and orchestration more than in page layout.
- Starting with the domain and service layer makes it easier to understand why the UI is shaped the way it is.

