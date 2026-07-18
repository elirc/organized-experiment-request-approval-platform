# Testing Strategy Notes

This file will evolve as we choose the testing approach.

Initial testing goals:

- protect core business workflows, not just render snapshots
- make approval routing behavior safe to change
- make authorization rules reviewable and testable
- keep tests aligned with likely regression risks

Initial testing layers to consider later:

- unit tests for pure workflow and permission logic
- integration tests for application services and persistence
- UI tests for critical request flows
- end-to-end tests for core happy paths and key failures

## Chosen direction

We are optimizing the architecture for testability first:

- pure policy and workflow logic is isolated from UI
- request orchestration lives in service modules
- persistence is abstracted behind store helpers

Why this matters:

- A strong engineer does not wait until the end to "add testability."
- The easiest tests to maintain usually come from good boundaries, not from adding a framework later.

Current tradeoff:

- We are prioritizing implementation breadth and teaching value over a large installed test stack in the first pass.
- The code is intentionally shaped so lightweight service tests can be added without re-architecting.

## Implemented testing approach

We are using a lightweight service-first test setup:

- Node's built-in test runner
- TypeScript execution through `tsx`
- isolated temporary mock-data directories so tests do not mutate the working app data

Why this is a good fit:

- it keeps the setup small
- it exercises the highest-value logic first
- it reinforces the lesson that good architecture makes testing easier

Initial test focus:

- authorization policy behavior
- workflow assignment generation
- request submission and approval transitions
- comment permissions and audit side effects
- admin workflow configuration and delegation permissions
- reporting visibility and export behavior

Implemented files:

- [`service-layer.test.ts`](/c:/Users/Owner/Desktop/z1/tests/service-layer.test.ts)
- [`store.ts`](/c:/Users/Owner/Desktop/z1/src/lib/data/store.ts)

Important finding from the test suite:

- a failed write originally left the mock persistence write queue in a rejected state
- that would have caused later mutations to fail for the wrong reason
- the fix was made in [`store.ts`](/c:/Users/Owner/Desktop/z1/src/lib/data/store.ts), not in the tests, because queue recovery belongs at the persistence boundary
