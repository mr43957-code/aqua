# Next.js Migration Plan (14.2.35 → Next.js 16.x) — Draft

**Status:** Planning only. **Do not upgrade** until audit approval and a dedicated branch (e.g. `upgrade/nextjs-16`) with backups/checkpoints.

## Current (observed)
- `next@14.2.35`, `react@18.3.1`, `react-dom@18.3.1`, `eslint-config-next@14.2.35`.
- App Router, `middleware.ts` (Edge/middleware convention in Next 14). `next.config.js` (CommonJS). TypeScript, Tailwind.

## Official references (must follow)
- Next.js 16 upgrade guide: https://nextjs.org/docs/app/guides/upgrading/version-16
- Codemods: https://nextjs.org/docs/app/guides/upgrading/codemods
- React docs: https://react.dev/

## Prerequisites
1. Confirm latest **stable** Next.js 16.x and compatible React 19.x at execution time (verify via npm registry / release notes). Do not use canary.
2. Pin Node.js to a version supported by target Next.js and Vercel; document in README/.nvmrc.
3. Full backup strategy: git branch, DB backup/Snapshot plan before any deploy of upgraded app.
4. Inventory breaking changes affecting: middleware → proxy naming/behavior if applicable, async Request APIs, caching defaults (Cache Components/PPR implications), image config, `next lint` behavior, Turbopack default build behavior.

## Proposed phased steps
1. **Branch:** `upgrade/nextjs-16` from approved base.
2. **Dependencies audit:** check compatibility of `@supabase/ssr`, `@supabase/supabase-js`, `framer-motion`, `gsap`, `resend`, `sharp`, `sonner`, Radix/UI libs if added later, testing libs (future). Upgrade peers incrementally.
3. **React 19:** upgrade `react`/`react-dom` and types together per Next 16 requirements.
4. **Next.js 16:** upgrade core + `eslint-config-next`.
5. **Codemods:** run official codemods; review every diff manually.
6. **Middleware:** review for “proxy” migration guidance in Next 16 docs; adjust `middleware.ts`/config as required.
7. **Async APIs:** verify `cookies()`, `headers()`, `params`, `searchParams` usage matches new async contracts where changed.
8. **Config:** review `next.config.js` for deprecated/changed options (images, experimental flags).
9. **Caching:** audit `revalidatePath`/`revalidateTag`/fetch caching; avoid caching auth/private pages.
10. **Build & run:** `npm run lint`, `type-check`, `build`, manual QA of critical flows (admin login, public pages, products, checkout/track if applicable).
11. **Turbopack:** validate production build with default Turbopack per Next 16; if plugin incompatibilities arise, document fallback and rationale.

## Rollback
- Keep `upgrade/nextjs-16` isolated; do not merge to main until staging validation passes. Rollback = revert merge/deploy to last known-good main build.

## Open questions
- Exact Next.js 16.x patch at time of execution.
- Whether any custom webpack-only setup exists (none obvious from `next.config.js` scan).