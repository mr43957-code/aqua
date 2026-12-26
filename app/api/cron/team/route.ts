// app/api/cron/team/route.ts — تشغيل الفريق الذكي بالجدول (n8n / Windows Task Scheduler / Cron)
import { NextRequest, NextResponse } from 'next/server';
import { runAllAgents } from '@/lib/team/runner';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

async function authorize(request: NextRequest): Promise<boolean> {
  const secret = process.env.TEAM_CRON_SECRET;
  if (!secret || secret.length < 8) return false;
  const header = request.headers.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : request.headers.get('x-team-secret') || '';
  return token === secret;
}

async function handle(request: NextRequest) {
  if (!(await authorize(request))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const force = request.nextUrl.searchParams.get('force') === 'true';
  const result = await runAllAgents(force);
  return NextResponse.json({ ok: true, ...result });
}

export async function GET(request: NextRequest) {
  return handle(request);
}

export async function POST(request: NextRequest) {
  return handle(request);
}
