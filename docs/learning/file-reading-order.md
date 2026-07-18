# File Reading Order

Suggested reading sequence once implementation begins:

1. `docs/architecture/00-project-goals.md`
2. `docs/architecture/01-major-decisions-log.md`
3. `docs/architecture/03-domain-model-notes.md`
4. [`src/lib/services/request-service.ts`](/c:/Users/Owner/Desktop/z1/src/lib/services/request-service.ts)
5. [`src/lib/services/workflow-service.ts`](/c:/Users/Owner/Desktop/z1/src/lib/services/workflow-service.ts)
6. [`src/lib/auth/policy.ts`](/c:/Users/Owner/Desktop/z1/src/lib/auth/policy.ts)
7. [`src/lib/data/store.ts`](/c:/Users/Owner/Desktop/z1/src/lib/data/store.ts)
8. [`src/components/request-form.tsx`](/c:/Users/Owner/Desktop/z1/src/components/request-form.tsx)
9. [`src/app/(app)/requests/[id]/page.tsx`](/c:/Users/Owner/Desktop/z1/src/app/(app)/requests/[id]/page.tsx)
10. [`src/components/workflow-rule-editor.tsx`](/c:/Users/Owner/Desktop/z1/src/components/workflow-rule-editor.tsx)
11. [`src/app/api/requests/[id]/status/route.ts`](/c:/Users/Owner/Desktop/z1/src/app/api/requests/[id]/status/route.ts)
12. [`tests/service-layer.test.ts`](/c:/Users/Owner/Desktop/z1/tests/service-layer.test.ts)
13. [`src/app/(app)/reports/page.tsx`](/c:/Users/Owner/Desktop/z1/src/app/(app)/reports/page.tsx)

Why this order:

- Starting with pages or components first often hides the real architecture.
- In enterprise apps, the durable value usually sits in the business rules, not the view layer.
