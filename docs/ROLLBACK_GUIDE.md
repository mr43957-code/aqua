# Rollback Guide

## Application (Vercel)
- Use Vercel **previous deployment** rollback to last known-good build.
- Ensure environment variables unchanged in a breaking way; if env changed, coordinate rollback.
- After rollback, verify critical flows (login, home, API health).

## Database (Supabase)
- Prefer **forward fixes** when possible. If a migration caused issues:
  - Use tested `rollback.sql` patterns only if they match what was applied and were reviewed.
  - For production, prefer Supabase PITR/backups per plan; restore is disruptive — follow Supabase runbooks.
- **Never** run unreviewed seed/fix SQL files from the repo on production.

## Checklist
1. Identify bad deploy (commit SHA, time).
2. Roll back app deployment.
3. Assess DB impact; if none, monitor. If schema/data changed, execute approved DB rollback/restore plan.
4. Communicate status and document incident in `docs/` or issue tracker.