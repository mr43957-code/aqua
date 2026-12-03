# Project Roadmap (Post–Initial Audit)

This roadmap follows the master prompt phases. **Phase 0–1 outputs are this `docs/` set (initial).** No production changes made in this audit pass.

## Phase gates
- Do not proceed past a failed phase without documented exception/approval.

## Sequence
1. **Phase 0 — Backup & Baseline** (complete draft): git baseline recorded once Git available; env/template documented; run baseline commands and fill `TESTING_REPORT.md`.
2. **Phase 1 — Repository Audit** (initial complete): see `AUDIT_REPORT.md`, `FEATURE_MATRIX.md`. Deepen with code review per module.
3. **Phase 2 — Supabase Audit**: complete `DATABASE_AUDIT.md` with live schema + RLS tests + storage policies.
4. **Phase 3 — Security Audit**: complete `SECURITY_AUDIT.md` with action-by-action authz review, API review, rate limiting plan, dependency audit.
5. **Phase 4 — Architecture & Migration Plan**: finalize `ARCHITECTURE.md`, confirm Next.js 16 target versions, approve plan.
6. **Phase 5 — Next.js 16 Upgrade**: on dedicated branch, follow `NEXTJS_MIGRATION.md`.
7. **Phase 6 — Design System**: consolidate tokens/components (builds on prior redesign work).
8. **Phase 7 — Website & Pages**: close gaps vs feature matrix, content/i18n decisions.
9. **Phase 8 — E-commerce**: define payments/shipping model, harden checkout/orders.
10. **Phase 9 — CMS & Admin**: RBAC, admin UX, missing sections (roles UI, analytics depth, SEO tools) as needed.
11. **Phase 10 — SEO & Performance**: metadata, sitemaps, CWV measurement.
12. **Phase 11 — Automated Testing**: unit/integration/E2E per strategy.
13. **Phase 12 — Staging Deployment**: Vercel preview + staging Supabase, full smoke/E2E.
14. **Phase 13 — Production Readiness**: checklists, backups, rollback verified.
15. **Phase 14 — Production Release**: controlled rollout.

## Immediate next actions (approved path required before coding)
- Provide this audit bundle for review/approval.
- After approval: create git branches, add `.env.example`, run baseline tests, complete DB/RLS evidence.