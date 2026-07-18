# Domain Model Notes

This file captures the evolving domain language and entity boundaries.

Initial candidate entities:

- User
- Role
- Request
- RequestType
- RequestStatus
- WorkflowRule
- ApprovalStep
- ApprovalAssignment
- Comment
- Attachment
- AuditEvent
- DelegationRule
- Notification
- SLAStatus
- ExportJob

Early modeling principles:

- Keep workflow configuration separate from individual request instances.
- Treat audit history as append-only event records, not mutable status notes.
- Separate request status from approval assignment status so the system can represent richer real-world states.
- Avoid encoding too much behavior directly into enums before we understand the approval engine design.

Open questions:

- Should request-type-specific fields live in a flexible schema, separate typed tables, or a hybrid model?
- How should parallel approvals and delegated approvals be represented?
- What is the right boundary between workflow rule definitions and runtime approval assignments?

## Chosen direction

We are using a hybrid model:

- explicit top-level entities for stable concepts such as `Request`, `WorkflowRule`, `ApprovalAssignment`, `Comment`, `Attachment`, `AuditEvent`, `DelegationRule`, and `Notification`
- flexible `formData` payloads for request-type-specific fields

Why this is the best fit here:

- The stable workflow concepts deserve first-class structure because reporting, permissions, audit history, and routing all depend on them.
- The request-type-specific fields are the part most likely to change as we add new request types or refine forms.
- Locking every request type into hard relational schema too early would create churn without teaching better architecture.

What a junior engineer might miss:

- If everything is stored in one generic blob, reporting and authorization become vague and brittle.
- If everything is deeply normalized too early, the team burns time migrating schemas for fields that are still evolving.

What a stronger engineer notices:

- The durable business concepts are not the same as the volatile form fields.
- Modeling those layers differently is often a better design than forcing one modeling strategy onto all data.

