# File Reading Order

Suggested reading sequence once implementation begins:

1. `docs/architecture/01-major-decisions-log.md`
2. `docs/architecture/03-domain-model-notes.md`
3. `docs/architecture/04-scheduling-engine-notes.md`
4. the scheduling service and slot-generation modules
5. booking and rescheduling services
6. authorization modules
7. persistence layer
8. booking UI and schedule views
9. admin settings modules

Why this order:

- In scheduling systems, the long-term complexity sits in rules and orchestration more than in page layout.
- Starting with the domain and service layer makes it easier to understand why the UI is shaped the way it is.

