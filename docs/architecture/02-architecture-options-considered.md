# Architecture Options Considered

## Stage 1: Overall architecture / app structure

### Context

The project must use the JavaScript/TypeScript ecosystem with React, Next.js, and Node-style backend patterns. The decision here is not whether to use that stack, but how to structure the application inside it.

### Option A: Next.js full-stack monolith with Server Actions as the primary mutation layer

What it is:

- One Next.js application using App Router.
- React Server Components for data-heavy pages.
- Server Actions handle most mutations directly from forms.
- Route handlers are used only where browser APIs or external integrations need explicit endpoints.

Strengths:

- Fast to start.
- Good developer ergonomics for form-heavy workflows.
- Reduces boilerplate for simple mutations.
- Keeps UI and server code physically close together.

Weaknesses:

- Important business logic can drift into action files near UI routes.
- Harder to preserve clean service boundaries if the team is not disciplined.
- Can become inconsistent when some features use actions and others use route handlers.

Likely future pain points:

- Workflow logic may become spread across multiple route segments.
- Cross-cutting concerns such as audit logging, authorization, and notifications can become repetitive.
- Testing server actions as a stable application boundary is less straightforward than testing explicit services.

When a team would choose this:

- The team wants maximum Next.js-native velocity.
- The product is moderate in complexity.
- The team is comfortable enforcing architectural boundaries through discipline and review.

### Option B: Next.js modular monolith with explicit application services and route-handler API boundaries

What it is:

- One Next.js application using App Router for the UI.
- Route handlers define the main server boundary for mutations and richer query endpoints.
- Domain logic lives in dedicated application and domain modules, not inside components or route files.
- Persistence, workflow, auth, audit, and notifications are separate internal modules.

Strengths:

- Strong separation of concerns while keeping deployment simple.
- Easier to test core business logic without rendering React.
- Easier to review because domain behavior lives in predictable modules.
- Ages well as request types, approval routing, and policy rules become more complex.

Weaknesses:

- Slightly more boilerplate up front.
- Some Next.js conveniences feel less magical because boundaries are more explicit.
- Requires discipline in naming and module structure early.

Likely future pain points:

- If taken too far, internal layering can become ceremonial.
- Developers may be tempted to bypass the intended service layer for quick UI-driven changes.

When a team would choose this:

- The app has real business rules, approval routing, auditability, and admin tooling.
- The team expects changing requirements and wants maintainability without early microservices overhead.
- The codebase is also being used as a teaching and review artifact.

### Option C: Split frontend and backend services from day one

What it is:

- Next.js is used primarily for the frontend.
- A separate Node backend service owns API endpoints, business logic, and persistence access.
- Shared types may live in a common package or be generated from contracts.

Strengths:

- Very explicit separation between UI and backend.
- Good fit when multiple clients or integrations are expected early.
- Can map well to organizations that already operate service-oriented platforms.

Weaknesses:

- Higher setup and operational complexity.
- More friction for local development, typing, contracts, and cross-service changes.
- Too much upfront structure for a first version unless there is a strong platform reason.

Likely future pain points:

- Overhead can dominate before the domain is stable.
- Engineers may spend effort on service boundaries before understanding the workflow domain.

When a team would choose this:

- Multiple non-web clients are expected soon.
- Independent deployment of backend and frontend is strategically important.
- There is already an organizational platform that favors service separation.

### Initial recommendation

Option B is the best starting point for this project.

Why:

- It keeps us within the required React + Next.js + TypeScript + Node-style stack.
- It gives the app a realistic enterprise shape without dragging us into premature distributed-system complexity.
- It creates strong boundaries for workflow, authorization, auditing, and request-type behavior, which are the parts most likely to grow.
- It produces a codebase that is easier to study because domain rules are not hidden in route files or components.

### Questions to revisit later

- Where should we use Server Actions, if anywhere, without undermining architectural boundaries?
- Should some report/export or background-style behavior use dedicated API endpoints even if simpler mutations use other mechanisms?
- At what point would this modular monolith need extraction into separate services?

