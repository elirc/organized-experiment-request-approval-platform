# Future Extension Risks

This file tracks places where today's decisions could create future friction.

Known areas to watch:

- request-type-specific fields may become awkward if we choose an inflexible data model
- approval routing may outgrow a simplistic linear-step design
- hidden permission logic can make support and admin work unsafe
- tightly coupling audit logging to UI-triggered actions can create blind spots
- weak module boundaries can make new request types expensive to add
- export/reporting features can become performance problems if built directly on UI query paths

The goal is not to design for every future possibility today. The goal is to make tradeoffs visible so the team knows what it is buying.

## Risks accepted by current choices

- The mock file-backed store is good for learning but not for concurrency-heavy production usage.
- The sequential workflow engine is extensible, but true parallel approvals would still require additional runtime modeling.
- Local filesystem attachments are appropriate for the study app, but object storage would be a better production fit.
- Synchronous notification creation is easy to understand, but queue-backed delivery would be safer once integrations grow.
- Flexible `formData` is powerful, but reporting on request-type-specific fields would need more deliberate modeling if analytics become central.

