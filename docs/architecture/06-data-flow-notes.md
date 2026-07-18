# Data Flow Notes

This file will explain how data moves through the system once the structure is chosen.

The target standard is:

1. UI collects or displays data
2. request is sent through a stable server boundary
3. application service orchestrates business rules
4. domain logic evaluates transitions and permissions
5. persistence layer saves state
6. audit and notification side effects are recorded
7. response is mapped back to UI-friendly data

Review heuristic:

- If business rules are happening only in React components, the boundary is wrong.
- If persistence code decides permissions, the boundary is wrong.
- If route files are hundreds of lines long, orchestration is likely in the wrong place.

## Chosen direction

This project uses a server-first modular monolith flow:

1. server-rendered pages load view models through service functions
2. focused client components handle rich form and action interactions where needed
3. route handlers receive mutations
4. application services validate, authorize, and orchestrate workflow behavior
5. the mock persistence layer reads and writes the local store
6. audit and notification side effects are created explicitly
7. pages re-render from the updated store

Why this is the best fit here:

- It mirrors how many real internal tools work while staying understandable for study.
- It keeps mutation boundaries explicit.
- It avoids a large global client-state system that would hide server concerns.

## Implemented files

- page loading: [`dashboard/page.tsx`](/c:/Users/Owner/Desktop/z1/src/app/(app)/dashboard/page.tsx), [`requests/page.tsx`](/c:/Users/Owner/Desktop/z1/src/app/(app)/requests/page.tsx)
- mutation boundary: [`api/requests/route.ts`](/c:/Users/Owner/Desktop/z1/src/app/api/requests/route.ts), [`api/requests/[id]/status/route.ts`](/c:/Users/Owner/Desktop/z1/src/app/api/requests/[id]/status/route.ts)
- orchestration: [`request-service.ts`](/c:/Users/Owner/Desktop/z1/src/lib/services/request-service.ts)
- persistence: [`store.ts`](/c:/Users/Owner/Desktop/z1/src/lib/data/store.ts)
