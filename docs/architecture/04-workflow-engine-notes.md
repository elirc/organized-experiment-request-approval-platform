# Workflow Engine Notes

The workflow engine is one of the most important parts of this system because it determines how requests move through review and approval.

Capabilities we expect:

- route requests differently based on request type
- support manager, finance, IT, and compliance involvement
- allow rejections and change requests
- support reassignment and delegation
- surface overdue and SLA state
- leave room for future conditional and parallel approval behavior

Design caution:

- Avoid baking workflow rules directly into UI code.
- Avoid mixing rule configuration with runtime execution state.
- Avoid simplistic "status only" designs that cannot answer who currently owns work and why.

Pending architecture work:

- decide how workflow definitions are represented
- decide how runtime assignments are created and advanced
- decide where approval transition rules live

## Chosen direction

We are implementing a configuration-driven sequential workflow engine with two distinct layers:

1. workflow definitions
2. runtime approval assignments

Workflow definitions describe:

- the request type they apply to
- the ordered approval steps
- which role or assignee source each step uses
- SLA expectations

Runtime assignments describe:

- the concrete assignee for a specific request step
- whether that step is pending, approved, rejected, reassigned, or change-requested
- when it was acted on
- who originally owned it and who owns it now

Why this is the best fit here:

- It keeps workflow configuration separate from runtime history.
- It makes audit logs and request timelines understandable.
- It avoids the common anti-pattern where a request only has a single status and no real record of who did what.

What a junior engineer might miss:

- A `Request.status` field is not enough to explain workflow behavior.
- Teams often need to answer operational questions like "who is waiting on this?" and "why is it overdue?"

What a stronger engineer notices:

- Approval systems are really state transition systems plus assignment systems.
- Separating those concerns early makes delegation, reassignment, SLA tracking, and future parallelism much easier to add.

## Implemented files

- [`workflow-service.ts`](/c:/Users/Owner/Desktop/z1/src/lib/services/workflow-service.ts)
- [`request-service.ts`](/c:/Users/Owner/Desktop/z1/src/lib/services/request-service.ts)
- [`page.tsx`](/c:/Users/Owner/Desktop/z1/src/app/(app)/requests/[id]/page.tsx)
- [`workflow-rule-editor.tsx`](/c:/Users/Owner/Desktop/z1/src/components/workflow-rule-editor.tsx)
