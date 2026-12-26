// scripts/team-rollback.mjs — التراجع عن تحديثات الفريق التلقائية المسجّلة في activity_logs
// الاستخدام: node scripts/team-rollback.mjs [--apply] [--task=task_key] [--limit=50]
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const apply = process.argv.includes('--apply');
const taskArg = process.argv.find((a) => a.startsWith('--task='))?.slice(7);
const limitArg = Number(process.argv.find((a) => a.startsWith('--limit='))?.slice(8) || '100');
const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });

const { data, error } = await admin
  .from('activity_logs')
  .select('id, action, entity_type, entity_id, entity_label, old_data, new_data, created_at')
  .order('created_at', { ascending: false })
  .limit(Math.max(limitArg, 10));

if (error) {
  console.error('activity_logs error:', error.message);
  process.exit(1);
}

const fixes = (data ?? []).filter((log) => {
  const old = log.old_data;
  const next = log.new_data;
  return (
    old &&
    typeof old === 'object' &&
    typeof old._team_auto_fix === 'string' &&
    next &&
    typeof next === 'object' &&
    next._team_auto_fix === old._team_auto_fix &&
    (!taskArg || old._team_auto_fix === taskArg)
  );
});

console.log(`Aqua Vision team rollback ${apply ? '[APPLY]' : '[DRY RUN]'} — ${fixes.length} auto-fix entries`);

let ok = 0;
let failed = 0;
for (const log of fixes) {
  const table = log.entity_type;
  const keyColumn = table === 'site_settings' ? 'key' : 'id';
  const targetId = log.entity_id;
  const patch = Object.fromEntries(
    Object.entries(log.old_data).filter(([k]) => k !== '_team_auto_fix')
  );
  if (!table || !targetId || Object.keys(patch).length === 0) {
    failed++;
    console.log(`SKIP ${log.id}: incomplete log`);
    continue;
  }
  if (!apply) {
    console.log(`WOULD RESTORE ${table}.${targetId} (${log.old_data._team_auto_fix}) => ${JSON.stringify(patch)}`);
    ok++;
    continue;
  }
  const { error: upd } = await admin.from(table).update(patch).eq(keyColumn, targetId);
  if (upd) {
    failed++;
    console.log(`FAIL ${table}.${targetId}: ${upd.message}`);
    continue;
  }
  await admin.from('activity_logs').insert({
    user_name: 'فريق Aqua الذكي',
    action: `تراجع عن تحديث تلقائي (${log.old_data._team_auto_fix})`,
    entity_type: table,
    entity_id: targetId,
    entity_label: log.entity_label,
    old_data: log.new_data,
    new_data: patch,
    severity: 'info',
    user_agent: 'aqua-team-rollback/1.0',
  });
  ok++;
  console.log(`RESTORED ${table}.${targetId} (${log.old_data._team_auto_fix})`);
}

console.log(`Done. restored=${ok} failed=${failed}${apply ? '' : ' (run with --apply to execute)'}`);
