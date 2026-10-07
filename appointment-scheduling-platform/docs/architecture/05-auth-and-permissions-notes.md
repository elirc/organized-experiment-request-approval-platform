# Auth And Permissions Notes

> **Status note (added in a later doc review):** the `appointment-scheduling-platform/` folder holds only these 10 Markdown planning files for a separate Appointment Scheduling Platform. It has no source code, no `package.json`, and no tests. Nothing under `src/` or `tests/` in this repository mentions appointments, bookings, or slots. The scheduling services, slot generation, booking flows, policy modules, and auth helpers described here are **not in this repository**. Read this file as a design proposal: the folder's own build journal (Stage 0) says these docs were scaffolded "before implementation". The code in this repository is the Request & Approval Platform, documented in the top-level `docs/` folder.

Roles we expect:

- Customer
- Staff Member
- Front Desk / Scheduler
- Business Admin

Important distinction:

- Authentication answers "who is this user?"
- Authorization answers "what can this user do in this context?"

Early permission design goals:

- keep coarse role checks separate from booking-context checks
- avoid hiding permissions in page components
- make staff/admin override behavior explicit
- make it easy to explain why a cancellation or reschedule was allowed or blocked

Likely future complexity:

- customers can manage only their own bookings and only within policy windows
- front desk can override certain policies but not everything
- staff may see only their schedules plus relevant customer context
- business admins may manage all settings without personally being bookable staff

## Chosen direction

Authentication choice:

- session-cookie authentication
- server-side identity resolution helpers
- local demo identities in the learning build
- a replaceable identity boundary so a real provider can be added later

Authorization choice:

- explicit role-aware policy checks
- booking-context checks layered on top of coarse role permissions
- override permissions modeled deliberately for front desk and business admin flows

Why this is the best fit here:

- it keeps local setup light so the project can focus on scheduling architecture
- it still teaches the right full-stack boundary between auth and authorization
- it supports both customer self-service and internal staff/admin flows without making provider integration the center of the codebase

What a junior engineer might miss:

- a customer being authenticated does not mean they can modify any appointment
- a staff member role does not automatically imply override powers
- permissions depend on both role and booking context

What a stronger engineer notices:

- auth providers come and go more easily than business rules
- if identity and permission logic are tightly coupled, later changes become expensive
- the most durable design move is keeping policy logic independent from the temporary identity mechanism
