# Security Audit — Initial

## Summary
Initial static review identifies **critical gaps in authorization** and several good practices (SSR auth cookies, service role usage confined to server modules in pattern). A full OWASP/Supabase checklist requires runtime testing and DB policy review.

## Positive observations
- `middleware.ts` protects `/admin/*` by requiring authenticated Supabase user (redirects otherwise).
- `lib/supabase/server.ts`: `createAdminClient()` uses `SUPABASE_SERVICE_ROLE_KEY` server-side only; comment states “server-side only”.
- `next.config.js` sets security headers (X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy, CSP). CSP allows `unsafe-inline`/`unsafe-eval` in script/style in places — increases XSS risk surface; evaluate tightening over time.
- No service role key usage observed in client components in sampled files.

## Critical / high findings
1. **No role-based access control (RBAC) enforced**
   - Admin layout allows any authenticated user who passes middleware? Middleware only checks `getUser()` success for admin paths. No check for admin role/claim/table.
   - Sample server action (`app/admin/products/actions.ts`) uses `createAdminClient()` and performs DB writes with **no verification** of caller identity/role inside the action.
   - **Risk:** Any valid Supabase Auth user could potentially invoke admin server actions if they can reach them (depending on deployment) or if client calls are crafted — must be enforced server-side.
2. **RLS reliance is unclear**
   - Because admin actions use service role (bypasses RLS), data protection relies entirely on app logic. Public paths may rely on anon + RLS — must verify policies.
3. **API routes not audited line-by-line**
   - `app/api/upload/route.ts`, `log-error`, `revalidate` need review for auth, validation, rate limiting, and file type/size checks.
4. **Rate limiting:** Not observed (no Upstash/rate limit middleware evident). Prompt requires rate limiting on auth, password reset flows (if any), forms, order/quote creation, sensitive search — **missing or unverified**.
5. **Secrets management:** No `.env.example`. Ensure production secrets only in hosting env (Vercel/Supabase), never committed.

## Recommendations (prioritized)
- Define roles (e.g. `user_profiles.role` or Supabase custom claims) and enforce in: middleware (optional fast-fail), every admin Server Action, and RLS policies where feasible.
- For mutations: prefer RLS with authenticated role where possible; if using service role, **always** verify session user and authorization in the action.
- Add rate limiting (e.g. Vercel/edge or Upstash) for public forms and auth endpoints.
- Review CSP to reduce `unsafe-*` where feasible (Next.js constraints apply).
- Run `npm audit` / dependency review; address high/critical vulnerabilities.
- Document incident/log handling for `api/log-error`.

## Out of scope for this file
- Penetration testing, automated DAST — requires dedicated engagement.