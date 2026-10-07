# Auth Decision Justification

> **Status note (added in a later doc review):** the `appointment-scheduling-platform/` folder holds only these 10 Markdown planning files for a separate Appointment Scheduling Platform. It has no source code, no `package.json`, and no tests. Nothing under `src/` or `tests/` in this repository mentions appointments, bookings, or slots. The scheduling services, slot generation, booking flows, policy modules, and auth helpers described here are **not in this repository**. Read this file as a design proposal: the folder's own build journal (Stage 0) says these docs were scaffolded "before implementation". The code in this repository is the Request & Approval Platform, documented in the top-level `docs/` folder.

## Chosen option

Option B: session-cookie auth with a pluggable identity boundary and local demo identities for development.

## Why this is the best choice for this project

This project is trying to optimize for two things at once:

- building a realistic scheduling SaaS
- building a codebase that is easy to study and reason about

Option B is the best fit because it protects both goals.

It is realistic enough:

- session-based auth is a very normal full-stack web application pattern
- server-side identity resolution is a realistic application boundary
- role-aware permissions for customer, staff, scheduler, and admin users can still be modeled accurately

It is practical enough:

- the app stays runnable without external auth provider setup
- the early project can spend effort on scheduling, conflict prevention, policies, and admin workflows
- contributors can understand the system without getting blocked by provider configuration

## Why Option A was not the best choice

Option A would have been simpler to run, but it teaches the wrong lesson in one important way: it makes it too easy for the app to become about account mechanics rather than scheduling mechanics.

That matters here because:

- password flows are not the interesting architectural problem in this project
- local account logic can distract from booking, availability, and policy modeling
- staff/admin access in a real business setting often evolves toward a more centralized identity model anyway

Option A is not bad. It is just less aligned with what this project is trying to teach.

## Why Option C was not the best choice

Option C is the most production-like on paper, but it would be a poor tradeoff for this stage.

Why:

- it would add setup friction early
- it would push us toward integration work before the scheduling domain is stable
- it would make the repo harder to run and harder to study

Strong engineers do not optimize for “most realistic possible” in isolation. They optimize for the most useful realism at the current stage of the project.

## What a junior engineer should learn from this

The best architecture choice is often not the most “advanced” one.

A junior engineer may think:

- external provider = more professional

But the stronger question is:

- what choice gives us the right boundaries while letting us focus on the real business complexity?

Here, the real business complexity is:

- who can book
- who can reschedule
- who can override policy
- who can see which schedule
- how those permissions interact with scheduling rules

Those are authorization and domain questions, not provider questions.

## What a stronger engineer notices

A stronger engineer notices that identity resolution and permission policy change at different speeds.

Examples:

- a business may change auth providers
- a startup may add SSO later
- customer registration flows may change

But these rules stay important regardless:

- customers can only manage their own bookings
- staff should only see relevant schedules
- front desk may override some policies but not all
- admins can manage settings and staffing rules

That means the durable architecture move is:

- isolate identity behind helpers
- centralize policy checks outside the UI
- keep booking permissions tied to domain rules, not auth wiring

## Codebase impact

This decision will shape the future codebase like this:

- auth/session helpers will be server-side modules
- route handlers and services will resolve the current actor through those helpers
- policy modules will determine whether actions are allowed
- UI components will consume permission-aware view models rather than inventing permission logic themselves

## Future migration path

Because we chose a pluggable auth boundary, the project can later evolve toward:

- a real auth provider for staff/admins
- customer self-service registration
- magic-link or passwordless login
- location-specific admin access rules

without forcing a redesign of scheduling or booking logic.

## Final takeaway

Option B is the best choice because it gives us the most valuable realism per unit of complexity.

That is usually what strong engineering looks like in early architecture decisions:

- not the fanciest option
- not the absolute simplest option
- the option that gives the cleanest long-term boundaries while keeping the team focused on the real domain

