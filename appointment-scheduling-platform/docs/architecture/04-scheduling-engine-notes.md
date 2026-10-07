# Scheduling Engine Notes

> **Status note (added in a later doc review):** the `appointment-scheduling-platform/` folder holds only these 10 Markdown planning files for a separate Appointment Scheduling Platform. It has no source code, no `package.json`, and no tests. Nothing under `src/` or `tests/` in this repository mentions appointments, bookings, or slots. The scheduling services, slot generation, booking flows, policy modules, and auth helpers described here are **not in this repository**. Read this file as a design proposal: the folder's own build journal (Stage 0) says these docs were scaffolded "before implementation". The code in this repository is the Request & Approval Platform, documented in the top-level `docs/` folder.

The scheduling engine is the heart of this application.

Capabilities we expect:

- generate bookable slots from rules
- respect business hours and staff hours
- account for service duration and buffers
- prevent double-booking
- respect blackout dates and time off
- enforce booking lead time and future booking horizon
- restrict services to eligible staff

Design caution:

- Do not place slot-generation logic in React components.
- Do not treat availability as a list of manual slots entered by admins.
- Do not mix appointment status handling with availability calculation without clear boundaries.

Pending architecture work:

- decide how scheduling rules are modeled
- decide how slot generation is implemented
- decide where conflict checks and booking validation live

## Chosen direction from stage 1

The app will be built as a modular monolith, which means the scheduling engine will live in explicit service and domain-style modules rather than in page files or UI components.

Why this matters:

- slot generation is shared logic, not page-specific logic
- booking validation, rescheduling checks, and conflict detection should be reusable across customer, staff, and admin flows
- strong boundaries make the scheduling engine easier to test in isolation

What this means for implementation later:

- App Router pages will compose schedule and booking views
- route handlers will provide explicit mutation boundaries
- scheduling rules and slot-generation logic will live in dedicated modules under the internal service/domain layer
