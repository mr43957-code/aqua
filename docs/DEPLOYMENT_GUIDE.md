# Deployment Guide (Observed + Recommendations)

## Observed
- Production URL mentioned: https://aquastar-omega.vercel.app/
- Next.js app typical for **Vercel** deployment. Supabase hosted separately.

## Environments (target)
- **Development:** local + dev Supabase project (recommended).
- **Preview/Staging:** Vercel preview deployments tied to non-production Supabase (or isolated schema) — **must not** use production DB.
- **Production:** Vercel production + production Supabase.

## Required environment variables (document and set in Vercel/Supabase secrets)
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (**server only**, never `NEXT_PUBLIC_*`)
- Any email/provider keys (e.g. Resend) used by API routes/actions — verify in code and add to this list.

Create `.env.example` with empty/non-secret placeholders (no real keys).

## Build
- `npm ci`
- `npm run build` (runs `next build`)

## Supabase migrations
- Apply migrations via Supabase CLI or dashboard in a controlled order. **Never** apply destructive SQL to production without backup and approval.
- Recommend: generate migration diffs in dev, review SQL, apply to staging, verify, then production.

## Post-deploy checks
- Smoke: home, key public routes, admin login, one read and one safe write in staging.
- Verify headers and CSP behavior in browser devtools.
- Monitor logs (Vercel + Supabase + app `api/log-error` if used).