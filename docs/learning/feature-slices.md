# Feature Slices

We intend to build this project in slices that map to realistic features:

- project setup and architecture foundation
- domain model and persistence setup
- auth and role scaffolding
- request draft and submission flow
- approval workflow execution
- comments, notes, and timeline
- workflow rule admin management
- delegation and reassignment
- SLA and overdue behavior
- reporting and export basics
- testing hardening and documentation pass

Each slice should be small enough to review but meaningful enough to teach something about the system.

Implementation emphasis for this learning build:

- infrastructure that is hard to set up but not central to the lesson is mocked behind boundaries
- architecture that teaches maintainability is implemented explicitly
- each slice should still feel like a plausible internal-tool code review

