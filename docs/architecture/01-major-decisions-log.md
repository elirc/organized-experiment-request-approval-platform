# Major Decisions Log

This file records major technical decisions after they are made. Pending decisions are tracked so the architecture history remains visible from the start.

| Date | Stage | Status | Decision | Why it matters | Notes |
| --- | --- | --- | --- | --- | --- |
| 2026-03-30 | Overall architecture / app structure | Chosen | Next.js modular monolith with explicit application services and route-handler mutation boundaries | This gives us enterprise-style separation of concerns without the overhead of splitting services too early. | UI in App Router, business rules in services, mock persistence behind store helpers (`readDatabase`/`updateDatabase` in `src/lib/data/store.ts`). *Correction: there is no repository layer; services mutate the whole DB object.* |
| 2026-03-30 | Authentication approach | Chosen | Session cookie plus pluggable identity boundary, implemented with a local demo user switcher for learning | We need real auth flow concepts without introducing external provider setup that distracts from architecture study. | Production would swap the demo provider for OIDC/SSO. |
| 2026-03-30 | Data modeling approach | Chosen | Normalized core entities plus flexible request-type form payloads | Stable workflow/audit concepts are modeled explicitly, while request-type-specific fields stay flexible. | Request shape changes become easier without constant schema churn. |
| 2026-03-30 | Workflow engine design | Chosen | Configuration-driven sequential approval engine with explicit runtime assignments | This cleanly separates workflow rules from per-request execution state and leaves room for later conditional or parallel evolution. | Good balance between realism and manageable complexity. |
| 2026-03-30 | Frontend data flow and state | Chosen | Server-first pages, URL-based list state, focused client components for rich forms/actions | This avoids unnecessary global client state while keeping interactive workflows ergonomic. | A strong default in modern Next.js apps. |
| 2026-03-30 | Validation strategy | Chosen | Boundary validation in API routes plus domain validation in services | Prevents invalid input at the edge while keeping business invariants out of UI code. | Reviewers can see both the input contract and the domain rules. *Correction: only the service half was built. Route handlers cast `request.json()` without checks (`src/app/api/requests/route.ts:9`, `src/app/api/requests/[id]/status/route.ts:13-16`), and `zod` is listed in `package.json` but imported nowhere. Domain validation is `validateRequestFields()` (`src/lib/services/request-service.ts:77-101`), run on submit only.* |
| 2026-03-30 | Authorization strategy | Chosen | RBAC plus request-context policy checks | Role names alone are not enough in approval systems; the request context matters. | Permissions are centralized instead of hidden in components. |
| 2026-03-30 | Notification strategy | Chosen | Persisted in-app notifications, generated synchronously as a mocked side effect | Good enough to model enterprise behavior without adding background infrastructure too early. | Keeps extension path open for email or queues later. |
| 2026-03-30 | Attachment handling | Chosen | Local filesystem storage with metadata in the mock store | It demonstrates the file boundary and metadata tracking without cloud storage setup. | Explicitly documented as a local-dev learning choice. |
| 2026-03-30 | Reporting/export approach | Chosen | Server-side filtered reporting with on-demand CSV export | This shows real reporting seams without introducing async export jobs yet. | Can evolve into job-backed exports later. |
| 2026-03-30 | Testing strategy | Chosen | Architecture-first design with testable service boundaries, plus deferred lightweight tests | The mock-backed service layer is intentionally designed so tests can target workflow, policy, and request orchestration. | Keeps the code review focus strong even before a full test suite. *Update: the tests were added on 2026-03-31. There are now 11 service-layer tests in `tests/service-layer.test.ts` (see `09-testing-strategy-notes.md`).* |

## Each decision checked against the code

| Decision | Held up? | What to know |
| --- | --- | --- |
| Modular monolith | Yes | Services in `src/lib/services`, routes in `src/app/api`. The longest route is 51 lines. |
| Session cookie + pluggable identity | Partly | The cookie value is the raw user id (`src/lib/auth/session.ts:12`, `:42-52`). That makes it forgeable, not a session. See `05-auth-and-permissions-notes.md`. |
| Normalized entities + flexible `formData` | Yes | Note that `formData` is all strings (`src/lib/domain/types.ts:73`). |
| Config-driven sequential engine | Yes, with an ordering gap | Order is enforced by "lowest `PENDING` row", not by who may act (finding F1 in `README.md`). |
| Server-first pages, URL list state | Yes | 3 client components. Filters live in `searchParams`. |
| Boundary + domain validation | **Half** | Corrected in the table above. |
| RBAC + request-context policy | Yes, with SoD gaps | ADMIN/SUPPORT bypass assignment (`src/lib/auth/policy.ts:48-50`); role pools can pick the requester (F2). |
| Synchronous persisted notifications | Yes | They commit in the same write as the state change. Nothing marks them read. |
| Local attachments | Yes, with unsafe ordering | The file is written before authorization (F12). |
| On-demand CSV | Yes | `src/lib/services/reporting-service.ts:39-57`. No neutralization of formula-leading cells. |
| Testing | Superseded | 11 tests now exist. 2 of them depend on the real date (F14). |

## A decision that was never logged

**Concurrency control.** The only concurrency mechanism is a module-level promise queue (`src/lib/data/store.ts:7`, `:43-51`). It serializes writes within one process and does nothing for reads or for multiple processes. That is a reasonable choice for a demo, but it shapes every workflow guarantee, so it deserves its own row. Suggested wording: "single-process write serialization via an in-memory queue; whole-file rewrite; no optimistic version check".
