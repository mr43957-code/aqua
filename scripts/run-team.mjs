const baseUrl = (process.env.TEAM_APP_URL || 'http://localhost:3000').replace(/\/$/, '');
const secret = process.env.TEAM_CRON_SECRET;
const force = process.argv.includes('--force') || !process.argv.includes('--schedule');

if (!secret || secret.length < 8) {
  console.error('Missing TEAM_CRON_SECRET (min 8 chars)');
  process.exit(1);
}

const url = `${baseUrl}/api/cron/team${force ? '?force=true' : ''}`;
console.log(`running team agents -> ${url}`);

const res = await fetch(url, {
  headers: { Authorization: `Bearer ${secret}` },
});

const body = await res.json().catch(() => ({}));
if (!res.ok) {
  console.error('Failed:', res.status, body);
  process.exit(1);
}

console.log('ran:', body.ran?.join(', ') || '(none)');
console.log('skipped:', body.skipped?.join(', ') || '(none)');
for (const [taskKey, outcome] of Object.entries(body.results ?? {})) {
  console.log(`- ${taskKey} [${outcome.status}] ${outcome.summary}`);
}
