# How A Junior Should Review This Project

When reviewing this codebase, do not only ask "does it work?"

Also ask:

- Is business logic hidden in the wrong place?
- Is permission logic duplicated?
- Does this change make future request types harder to add?
- Are statuses and workflow transitions explicit and understandable?
- Are side effects such as audit logs and notifications handled consistently?
- Can I trace this feature without reading the whole app?

Common junior review mistakes:

- focusing too much on component styling and too little on business rules
- approving complex status logic without asking for transition tests
- missing duplicated permission checks because they "look small"
- not asking how a feature will behave when requirements change

What stronger reviewers notice:

- whether the change preserves architectural boundaries
- whether naming communicates intent
- whether domain concepts are leaking into generic utilities
- whether future maintenance cost is quietly increasing


## The six questions, answered for this codebase

| Question | Answer from the code | Evidence |
| --- | --- | --- |
| Is business logic hidden in the wrong place? | Mostly no. One leak: `allowResubmit` is computed in the page | `src/app/(app)/requests/[id]/page.tsx:23-24` |
| Is permission logic duplicated? | **Yes, once.** The download route re-implements `canViewRequest()` | `src/app/api/attachments/[id]/route.ts:28-36` vs `src/lib/auth/policy.ts:31-41` |
| Does a change make new request types harder? | Adding a type touches the `RequestTypeKey` union, `REQUEST_TYPE_DEFINITIONS`, `getDefaultWorkflowRules()`, and the hard-coded type list in reporting | `src/lib/services/reporting-service.ts:28` |
| Are statuses and transitions explicit? | Explicit, yes; *complete*, no. Terminal transitions do not close sibling rows | F5 in `../architecture/README.md` |
| Are audit and notification side effects consistent? | Audit, yes: every mutation writes one. Notifications, mostly: reject and request-changes notify only the requester, so approvers of the remaining `PENDING` steps are never told the request ended. Nothing marks notifications read | `src/lib/services/request-service.ts:435-440`, `:453-458` |
| Can I trace a feature without reading the whole app? | Yes. One service file plus one route per feature | — |

## Senior review table: what a strong reviewer would flag

Severity is a judgment call for an internal approval tool, where separation of duties is the whole point of the product.

| # | Severity | Finding | Where | Suggested fix |
| --- | --- | --- | --- | --- |
| 1 | High | Later-step approver can act on the current step | `policy.ts:52-57` + `request-service.ts:379-382` | Check that the acting user owns `approval` |
| 2 | High | Requester can be their own approver (role pool, reassignment, admin override) | `workflow-service.ts:71`, `request-service.ts:559`, `policy.ts:48-50` | Exclude `requesterId` in resolution, reassignment and action |
| 3 | High | Internal notes leak to requesters | `request-service.ts:189-191` | Filter by `canAddInternalComment(user)` on read |
| 4 | High (if ever deployed) | Unsigned user-id cookie | `session.ts:12` | Sign it, or use random session ids |
| 5 | Medium | Reject leaves `PENDING` rows | `request-service.ts:425-458` | Mark remaining rows `SKIPPED` |
| 6 | Medium | Upload written before authz; no limits | `attachments/route.ts:26-42` | Authorize first; cap size; allow-list types |
| 7 | Medium | No input validation at routes; unknown action means "changes" | `status/route.ts:13-16`, `request-service.ts:444` | Validate the payload with a schema |
| 8 | Medium | Errors swallowed by reassign and comments routes | `reassign/route.ts:16-20`, `comments/route.ts:21-23` | Surface errors |
| 9 | Low | Non-atomic file write | `store.ts:50` | Write to a temp file, then rename |
| 10 | Low | Date-dependent tests | `tests/service-layer.test.ts:91`, `:124` | Inject the clock |

## Practice: review a hypothetical diff

Imagine a PR that adds this line after `request-service.ts:382`:

```ts
if (approval.assignedToUserId !== user.id) throw new Error("Not your step.");
```

**Questions a junior should ask.** Does this break delegators? (Yes. `canTakeWorkflowAction()` also accepts `originalAssigneeId` at `policy.ts:56`, so a delegator would now be refused.) Does it break ADMIN/SUPPORT overrides? (Yes, which might be intended.) Is there a test? (The existing test at `tests/service-layer.test.ts:135` has Ian approving his own row, so it still passes. No test covers the refused cases.)
