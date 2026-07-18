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

