# Project Goals

## Product goal

Build a realistic internal enterprise application for managing requests and approvals such as:

- software access requests
- purchase approvals
- onboarding requests
- policy exception requests

The application should feel like a real system that internal teams could use, not a tutorial CRUD demo.

## Technical goals

- Use a modern JavaScript/TypeScript stack centered on React, Next.js, and Node-style backend patterns.
- Build with clean separation between UI, business logic, persistence, authorization, and workflow behavior.
- Favor maintainable modular design over shortcuts that make later changes fragile.
- Keep the codebase realistic enough for review and architecture practice.

## Learning goals

- Practice reading a medium-to-large codebase.
- Practice understanding tradeoffs rather than only copying patterns.
- Practice reviewing changes in PR-sized slices.
- Practice seeing where junior engineers often place logic in the wrong layer.
- Practice recognizing how stronger engineers design for change without overengineering.

## Product constraints

- The system must support multiple request types with different forms and routing rules.
- The system must support drafts, submission, approval, rejection, change requests, comments, history, and auditability.
- The system must support role-aware behavior for requester, approvers, reviewers, admins, and support staff.
- The system should leave room for future features such as escalations, conditional approvals, new dashboards, and new request types.

## Code quality constraints

- Avoid giant files and hidden business logic in React components.
- Avoid mixing authorization rules directly into presentation code.
- Avoid magical abstractions that hide important workflow behavior.
- Keep the architecture understandable enough that a reviewer can trace how a request moves through the system.

## Delivery strategy

We will build this in stages, and each major stage will include:

1. the decision to make
2. realistic options
3. tradeoff discussion
4. a recommendation
5. a recorded decision
6. implementation in reviewable slices

