# Architecture (Current — Observed)

## Overview
- **Framework:** Next.js 14.2 (App Router), React 18, TypeScript.
- **Hosting target (reported):** Vercel. **Database/Auth/Storage:** Supabase (PostgreSQL + Auth + Storage).

## Frontend
- Server Components by default (Next App Router pattern); Client Components used for interactive UI (forms, carousels, admin editors) — requires full scan to quantify.
- Styling: Tailwind CSS + global CSS (`app/globals.css`), design tokens in Tailwind config (per prior work). Arabic/RTL present in layouts/components.
- State: Zustand present (`zustand` in deps), React Hook Form + Zod for forms in parts of stack.

## Backend / data
- **Server-side Supabase:** `lib/supabase/server.ts` creates SSR client bound to request cookies for auth context.
- **Service role:** `createAdminClient()` for privileged operations in server actions/routes (bypasses RLS). Must remain server-only.
- **Public anon:** `createPublicClient()` cached singleton for public reads (pattern observed).
- **Server Actions:** used in `app/admin/**/actions.ts` and possibly elsewhere (e.g. `lib/actions/*`). Many admin mutations use service role.
- **API Routes:** `app/api/log-error`, `app/api/revalidate`, `app/api/upload`.

## Auth & session
- Supabase Auth with SSR cookie handling (`@supabase/ssr`). Middleware refreshes/reads session for admin route protection only.

## Content & commerce (observed modules)
- Products, categories, brands (actions colocated in products actions file), projects, services, articles/blog, FAQs, partners, slider, testimonials, orders, quotes, contacts, site settings/footer/site builder/theme builder assets, media library, chat (live + internal), logs, notifications.

## Gaps / risks
- No documented layered architecture (domain/services separation) — logic often inside route handlers/actions/components.
- No evidence of background job system (e.g. queues) for emails/heavy tasks beyond direct calls (Resend dependency present).
- Caching strategy (ISR/tags) used in places (`revalidatePath`, `revalidateTag`) but not comprehensively documented.

## Recommended target (aligned with prompt)
- Clear separation: UI → application services → data access (Supabase clients/adapters) → validation (Zod) at boundaries.
- Centralize authz checks (roles/permissions) in a shared server utility; enforce in actions and sensitive routes.
- Document data flows for checkout/orders/payments once implemented.