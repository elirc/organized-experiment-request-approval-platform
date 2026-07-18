# Auth And Permissions Notes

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
