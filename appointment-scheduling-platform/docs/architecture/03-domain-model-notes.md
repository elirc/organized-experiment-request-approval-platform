# Domain Model Notes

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

