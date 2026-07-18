# Scheduling Engine Notes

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
