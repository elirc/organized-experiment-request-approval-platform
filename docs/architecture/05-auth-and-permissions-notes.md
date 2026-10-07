# Auth And Permissions Notes

The initial business roles are:

- Employee / Requester
- Manager / Approver
- Finance Approver
- IT Approver
- Compliance Reviewer
- Admin / Operations
- Support / Internal Staff

Important distinction:

- Authentication answers "who is this user?"
- Authorization answers "what can this user do in this context?"

Early permission design goals:

- Keep coarse authentication separate from fine-grained request access checks.
- Avoid hiding permission logic inside components.
- Make it easy to answer why a user could or could not take an action.
- Support both role-based permissions and request-context permissions.

Likely future complexity:

- A manager can approve some requests but not all requests.
- Support staff may need broad read access but limited mutation rights.
- Admins may configure workflows without being approvers in normal request flows.

## Chosen direction

Authentication choice:

- a session cookie represents the authenticated user
- the identity source is abstracted behind server-side session helpers
- the running app uses a local demo-user sign-in experience instead of external SSO

Authorization choice:

- coarse permissions come from roles
- fine-grained access comes from request-context policy checks

Why this is the best fit here:

- It keeps the app runnable and easy to study without requiring external identity setup.
- It still teaches the right architectural boundary: identity resolution is separate from authorization decisions.
- It prevents permission logic from being scattered in React components.

What a junior engineer might miss:

- "User has manager role" does not automatically mean "user can approve this request."
- Approvals depend on runtime assignment context, delegation, reassignment, and request ownership.

What a stronger engineer notices:

- Authentication and authorization change at different rates.
- If they are tightly coupled, swapping identity providers later becomes much harder than it should be.


## Corrections and gaps (verified against the code)

The direction above is sound. These are the places where the code is weaker than the prose suggests.

1. **"The identity source is abstracted": half true.** `session.ts` does hide cookie handling behind `getCurrentUser()`, `requireAuthenticatedUser()` and `requireAuthenticatedApiUser()` (`src/lib/auth/session.ts:10-40`). But the cookie value *is* the user id (`:12`, `:42-52`). It is not signed, not random, and not looked up in a session table. Any client that sets `rap_session=user-olivia` is Olivia, an ADMIN. The login route also accepts any posted `userId` (`src/app/api/auth/login/route.ts:9-15`). Both are fine for a demo switcher. Swapping in OIDC would replace this file entirely, not plug into it.
2. **There is no global auth guard.** No `middleware.ts` or `proxy.ts` exists under `src/`. Pages are protected because `src/app/(app)/layout.tsx:14` calls `requireAuthenticatedUser()`. Each API route calls `requireAuthenticatedApiUser()` itself. Forgetting the call in a new route leaves that route open.
3. **"Unauthorized" usually becomes HTTP 500.** `requireAuthenticatedApiUser()` throws a plain `Error("Unauthorized")` (`session.ts:32-40`). Only `api/requests/route.ts`, `status/route.ts` and `admin/workflow-rules/[id]/route.ts` call it inside `try`, and they turn it into a 400. In the comments, reassign, upload, download, delegations and export routes, the call sits outside any `try`. Traced, not run: Next.js would answer those with its default 500.
4. **Policy decides who may *write* internal notes, not who may *read* them.** See finding F11 in `README.md`.
5. **The attachment download route re-implements `canViewRequest()` inline** (`src/app/api/attachments/[id]/route.ts:28-36`) instead of importing it. The two copies currently agree. This is exactly the "duplicated permission check" that `how-a-junior-should-review-this-project.md` warns about.

## Separation of duties matrix (what the code allows today)

| Question | Answer | Evidence |
| --- | --- | --- |
| Can a requester approve their own request? | **Yes**, if they hold the pool role for a later step (F2), are ADMIN or SUPPORT (F3), or are reassigned to it (F4) | `workflow-service.ts:70-72`, `policy.ts:48-50`, `request-service.ts:559-571` |
| Can one person approve two sequential steps? | **Yes.** The holder of step 2 can approve step 1 (F1) | `policy.ts:52-57` + `request-service.ts:379-382` |
| Can a delegator still act after delegating? | **Yes.** Both `assignedToUserId` and `originalAssigneeId` pass | `policy.ts:56` |
| Can SUPPORT, who sees everything, also approve everything? | **Yes**, including requests where SUPPORT is the requester | `policy.ts:48-50` |
| Can a non-admin edit workflow rules? | No. ADMIN or SUPPORT only, checked before the write | `admin-service.ts:21-23` |
| Can a delegation point to oneself or to the requester? | Yes. `createDelegation()` stores inputs unvalidated | `admin-service.ts:77-87` |

## Exercise ladder: permissions

**Goal 1.** Using only `policy.ts`, list every role that can act on *any* in-review request.
**Check:** ADMIN and SUPPORT (`:48-50`). In the seed that is Olivia and Sam.

**Goal 2.** Find the line that would have to change to stop Fiona being assigned her own finance step.
**Check:** `workflow-service.ts:71`. Filter `getUsersByRole(step.role, db)` to exclude `requester.id`. Then decide what happens when the pool is empty: the fallback at `:74-82` would route it to SUPPORT.

**Goal 3.** Explain why the reassign dropdown is not a control.
**Check:** `availableAssignees` (`request-service.ts:234`) only shapes the `<select>`. The route forwards any `assigneeId` from the form body (`src/app/api/requests/[id]/reassign/route.ts:13`), and the service accepts any existing user (`request-service.ts:559`).

**Goal 4.** Design a signed session without a database.
**Check:** store `userId.HMAC(secret, userId)` in the cookie and verify it in `getCurrentUser()` (`session.ts:10-20`). That is the only function that reads the cookie.
