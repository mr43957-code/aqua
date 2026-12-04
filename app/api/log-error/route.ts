// app/api/log-error/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { logError } from '@/lib/utils/logger';
import { checkRateLimit } from '@/lib/utils/rate-limit';

const MAX_BODY_BYTES = 16 * 1024; // 16KB
const MAX_MESSAGE = 500;
const MAX_DIGEST = 200;
const MAX_STACK = 4000;
const MAX_URL = 500;

function clientIp(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0]!.trim();
  return request.headers.get('x-real-ip') || 'unknown';
}

function clip(value: unknown, max: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, max) : undefined;
}

export async function POST(request: NextRequest) {
  const ip = clientIp(request);
  const limit = checkRateLimit(`log-error:${ip}`, 20, 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    );
  }

  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) {
      return NextResponse.json({ ok: false }, { status: 413 });
    }

    const body = raw ? JSON.parse(raw) : {};
    if (body === null || typeof body !== 'object') {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    await logError(clip(body.message, MAX_MESSAGE) ?? 'خطأ في العميل', {
      digest: clip(body.digest, MAX_DIGEST),
      stack: clip(body.stack, MAX_STACK),
      url: clip(request.headers.get('referer'), MAX_URL),
    });
  } catch {
    // Swallow - logging must never throw
  }

  return NextResponse.json({ ok: true });
}
