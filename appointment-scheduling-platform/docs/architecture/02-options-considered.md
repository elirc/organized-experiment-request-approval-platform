# Options Considered

> **Status note (added in a later doc review):** the `appointment-scheduling-platform/` folder holds only these 10 Markdown planning files for a separate Appointment Scheduling Platform. It has no source code, no `package.json`, and no tests. Nothing under `src/` or `tests/` in this repository mentions appointments, bookings, or slots. The scheduling services, slot generation, booking flows, policy modules, and auth helpers described here are **not in this repository**. Read this file as a design proposal: the folder's own build journal (Stage 0) says these docs were scaffolded "before implementation". The code in this repository is the Request & Approval Platform, documented in the top-level `docs/` folder.

## Stage 1: Overall architecture / app structure

### Context

The project must use TypeScript, React, and Next.js App Router, but we still need to choose how to structure the app inside that stack.

### Option A: Next.js full-stack app with Server Actions as the main mutation layer

What it is:

- One Next.js App Router app.
- Server Components for page loading.
- Server Actions handle most booking, admin, and scheduling mutations.
- Route handlers are used only for special endpoints such as exports or webhooks.

Strengths:

- Very fast to build initially.
- Good ergonomics for form-heavy admin and booking flows.
- Lower visible boilerplate.

Weaknesses:

- Scheduling and authorization logic can drift close to route segments and components.
- Mutation boundaries may become inconsistent across the app.
- Harder to keep a clean service layer unless the team is very disciplined.

Likely future pain points:

- Slot-generation and booking rules may end up duplicated across action files.
- Reschedule/cancellation policy logic can become harder to audit.
- Rich test coverage is harder if business logic is spread across UI-adjacent modules.

When a team would choose this:

- The app is medium complexity.
- The team values Next.js-native speed over explicit backend-style boundaries.
- Strong architectural discipline already exists on the team.

### Option B: Next.js modular monolith with route-handler mutations and explicit application services

What it is:

- One Next.js App Router app.
- Server-rendered pages for data-heavy screens.
- Route handlers provide explicit mutation and query boundaries where needed.
- Business rules live in dedicated service/domain modules for scheduling, booking, customers, and admin settings.

Strengths:

- Very good separation of concerns without introducing distributed-system complexity.
- Scheduling logic stays centralized and testable.
- Easier to reason about authorization, conflict detection, and slot generation.
- Produces a strong study codebase because important rules have predictable homes.

Weaknesses:

- More structure up front.
- Slightly more boilerplate than a pure action-driven approach.
- Requires discipline in naming and folder boundaries early.

Likely future pain points:

- If over-layered, internal modules can become ceremonial.
- Some developers may try to bypass services for “quick” page-specific fixes.

When a team would choose this:

- The app has real business rules and non-trivial scheduling constraints.
- The team expects changing requirements and wants maintainability without early microservices overhead.
- The codebase is also intended for learning and review practice.

### Option C: Separate Next.js frontend and standalone backend service from day one

What it is:

- Next.js is primarily the frontend.
- A separate backend service owns scheduling logic, appointments, staff availability, and persistence.
- The frontend talks to that backend through explicit API contracts.

Strengths:

- Very explicit boundary between UI and business logic.
- Good fit if mobile clients, public APIs, or third-party integrations are expected early.
- Can scale organizationally if separate frontend/backend teams exist.

Weaknesses:

- Higher setup and operational overhead.
- More friction for local development and cross-layer refactors.
- Too much architectural weight before the scheduling domain has stabilized.

Likely future pain points:

- A lot of effort may go into service contracts before the domain model is well understood.
- Teams can spend time on infrastructure ceremony instead of solving booking and scheduling rules well.

When a team would choose this:

- Multiple clients are planned early.
- A public booking API is strategically important from the start.
- The organization already works comfortably with split services.

### Initial recommendation

Option B is the best starting point.

Why:

- Scheduling platforms accumulate rule complexity quickly: availability windows, buffers, blackout periods, reschedule policies, service eligibility, and conflict prevention.
- Those rules deserve explicit service and domain modules, not UI-adjacent sprawl.
- We still keep deployment simple by staying in a modular monolith.
- This produces the strongest codebase for study and review because the important logic has stable, inspectable boundaries.

## Stage 2: Auth and permissions strategy

### Context

This app needs both authentication and role-aware authorization across very different actors:

- customers managing their own bookings
- staff members viewing and updating their schedules
- front desk staff creating and overriding bookings
- business admins managing settings, services, and staff

### Option A: Local app auth with email/password-style mock accounts and centralized policy checks

What it is:

- The app owns sign-in directly.
- Accounts are stored locally for the project.
- Authorization is handled through explicit policy helpers and service-layer checks.

Strengths:

- Simple to run locally.
- Easy to understand end-to-end.
- Good fit for a study project and internal role simulation.

Weaknesses:

- Not very realistic for how many real businesses handle staff authentication.
- Password and account lifecycle concerns add noise that is not central to scheduling architecture.
- Later migration to an external identity provider can be awkward if the boundary is not designed well.

Likely future pain points:

- Staff/admin auth may feel less realistic than SSO-backed internal access.
- More effort may go into account mechanics than booking and scheduling behavior.

When a team would choose this:

- The product is very early-stage and self-contained.
- External identity integration is not a near-term concern.

### Option B: Session-cookie auth with pluggable identity boundary and local demo identities for development

What it is:

- The app uses session-based authentication.
- Identity resolution is abstracted behind server-side helpers.
- The running learning build uses demo identities locally.
- The boundary is designed so a real provider can replace the demo layer later.

Strengths:

- Good balance of realism and practicality.
- Keeps the app runnable without external setup.
- Teaches the right separation between identity and authorization.
- Works well for both customer and staff/admin role simulation in a study repo.

Weaknesses:

- Still not true production auth.
- Some auth flows are intentionally simplified.

Likely future pain points:

- Customer self-service registration and password reset would still need real product work later.
- External-provider integration would require an implementation pass, even if the boundary is ready.

When a team would choose this:

- The project needs to stay easy to run locally.
- The team wants realistic boundaries without heavy identity setup up front.

### Option C: External identity provider from day one

What it is:

- The app integrates with a real auth provider immediately.
- Staff/admins and possibly customers authenticate through that provider.

Strengths:

- More production-like auth flows.
- Avoids building auth mechanics yourself.
- Good fit if external identity is central to the product strategy.

Weaknesses:

- More setup and integration friction.
- Can slow down domain modeling and scheduling work early.
- May complicate a self-contained study repo.

Likely future pain points:

- Local setup and contributor onboarding become heavier.
- The codebase can become auth-integration-heavy before core scheduling rules are solid.

When a team would choose this:

- Identity is strategically important from the start.
- The product is already integrating with a real business environment.

### Initial recommendation

Option B is the best fit.

Why:

- It keeps the project easy to run and study.
- It teaches the right architecture: auth identity is a replaceable boundary, while permission checks remain in policy and service modules.
- It fits both customer and staff/admin scenarios without dragging the early project into provider setup work.
