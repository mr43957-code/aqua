# Database Audit (Supabase/PostgreSQL) — Initial (File-Based)

**Important:** This audit is based on repository migration SQL files under `supabase/migrations/` and code usage patterns. **Live database state, actual RLS policies applied, indexes, and storage bucket configuration must be verified in the Supabase Dashboard or via migrations history** before production decisions.

## Migration files observed
- `0001_complete_schema.sql`
- `0002_rls_policies.sql`
- `0003_storage_setup.sql`
- `0004_rename_aqua_vision.sql`
- `0005_add_global_background.sql`
- `0006_footer_columns.sql`
- `0007_chat.sql`
- `rollback.sql`
- `seed.sql` and `seed_products*.sql` (multiple), `fix_rls_products_minimal.sql` (unreviewed artifacts noted in repo)

## Required audit checklist (to complete)
- [ ] List all tables, columns, PKs, FKs, constraints, enums from `0001_*` and subsequent alters.
- [ ] Document every RLS policy from `0002_rls_policies.sql` and any later policy changes (search SQL for `POLICY`, `ENABLE ROW LEVEL SECURITY`).
- [ ] Verify each public/admin table has appropriate RLS enabled and policies for: anon, authenticated, and any custom roles (if used).
- [ ] Storage: buckets, public/private, policies from `0003_storage_setup.sql` and Dashboard.
- [ ] Functions/triggers/views referenced in migrations or app code.
- [ ] Indexes for hot paths (products, projects, orders, quotes, search).
- [ ] Backup/restore procedure verified (Supabase backups/PITR plan) before any migration apply.

## Code-level observations (risk hints)
- Many admin writes use **service role** (`createAdminClient`) in server actions, bypassing RLS — security depends on application-layer authz (currently weak/missing). Public reads sometimes use cached anon client.
- Public data layer (`lib/actions/public-data.ts` per project history) should be reviewed for exact queries and whether they rely on RLS or are service-role-based.

## Actions required
1. Export schema (e.g. `supabase db dump --schema public` in a controlled env) and compare to migrations.
2. Test RLS as: anon, authenticated non-admin, and admin user (once roles defined).
3. Document ERD (can derive from `0001` + alters).
4. Do **not** run `seed_products*.sql` or `fix_rls_products_minimal.sql` against production without review and approval.

*Status: **Incomplete** — pending live DB inspection.*