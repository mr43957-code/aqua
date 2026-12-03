# Testing Report (Baseline)

## Current state (observed)
- No test runner configured in `package.json` (no Jest/Vitest/Playwright scripts).
- Available checks: `npm run lint`, `npm run type-check`, `npm run build`.

## Executed (2026-12-03, local Windows)
| Check | Command | Result | Notes |
|-------|---------|--------|-------|
| TypeScript | `npm run type-check` (`tsc --noEmit`) | **PASS** | No output/errors. |
| Lint | `npm run lint` (`next lint`) | **PASS** | “✔ No ESLint warnings or errors”. |
| Build | `npm run build` (`next build`) | **PASS (with placeholder env)** | Built with `NEXT_PUBLIC_SUPABASE_URL=https://placeholder.supabase.co`, `NEXT_PUBLIC_SUPABASE_ANON_KEY=placeholder-anon-key`, `SUPABASE_SERVICE_ROLE_KEY=placeholder-service-key` (required for prerender/data paths). Warnings: webpack cache big strings, browserslist outdated (non-fatal). Output shows static + dynamic routes generated. |

## Not executed
- `npm ci` clean install verification (relied on existing `node_modules` state).
- `npm audit` triage.
- Unit/Integration/E2E tests (none implemented).
- Runtime E2E against real Supabase/staging.

## Follow-ups
- Add `.env.example` (done in repo). Do not commit real secrets.
- Run audits in CI with documented Node version and real staging env for integration checks.
- Address browserslist/update note when convenient (`npx update-browserslist-db@latest`).

## Quote calculator & instant pricing (2026-12-03)

Feature branch: `feature/quote-calculator`.

| Check | Result | Notes |
|-------|--------|-------|
| `npm run type-check` | **PASS** | Includes new `lib/quote`, calculator, admin editor and action. |
| `npm run lint` | **PASS** | No warnings. |
| `npm run build` | **PASS (placeholder env)** | `/quote`, `/admin/quote-pricing` and 56 routes generated. |
| Browser smoke test — default pricing | **PASS** | 5-step wizard, live dimensions, 16 calculated line items for an 12×4 m pool, no monetary values while pricing is disabled. |
| Browser smoke test — enabled pricing (temporary preview route) | **PASS** | Line items + subtotal + 5% contingency + 14% VAT = total (209,580 EGP), ±range, WhatsApp summary and print view all matched. |
| WhatsApp validation | **PASS** | Blocks empty name/short phone, includes dimensions, add-ons and pending-price notice. |
| Print view | **PASS** | Self-contained RTL document; hides prices when pricing is not approved. |

Notes:
- No financial numbers are rendered until `quote_pricing.enabled = true` and every required line has a price.
- Prices are stored in `site_settings` (`key = quote_pricing`, JSON in `value`) — no schema migration.
- Real prices must be entered from `/admin/quote-pricing`; defaults remain zero and disabled.
