# Domain Model Notes

> **Status note (added in a later doc review):** the `appointment-scheduling-platform/` folder holds only these 10 Markdown planning files for a separate Appointment Scheduling Platform. It has no source code, no `package.json`, and no tests. Nothing under `src/` or `tests/` in this repository mentions appointments, bookings, or slots. The scheduling services, slot generation, booking flows, policy modules, and auth helpers described here are **not in this repository**. Read this file as a design proposal: the folder's own build journal (Stage 0) says these docs were scaffolded "before implementation". The code in this repository is the Request & Approval Platform, documented in the top-level `docs/` folder.

Initial candidate entities:

- User
- Customer
- StaffProfile
- Service
- StaffService
- AvailabilityRule
- TimeOffBlock
- Appointment
- AppointmentHistoryEvent
- BusinessHours
- Location
- ScheduleSetting

Early modeling principles:

- Keep appointment lifecycle state separate from availability rules.
- Treat slot generation as derived logic, not manually entered data.
- Keep history as append-only records rather than rewriting appointment truth.
- Separate staff eligibility for services from staff availability.

Open questions:

- How much should scheduling settings be global versus location-specific?
- How should recurring staff hours and one-off time blocks be represented?
- What is the cleanest boundary between appointment state and appointment history?

