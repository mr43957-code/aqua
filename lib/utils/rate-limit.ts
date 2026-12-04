// lib/utils/rate-limit.ts — حد بسيط لمعدل الطلبات داخل نسخة السيرفر
// ملاحظة: هذا الحد يعمل لكل instance على حدة. للحماية الكاملة على Vercel
// يُفضّل إضافة Upstash Redis أو Cloudflare Turnstile لاحقاً.
import { headers } from 'next/headers';

type Bucket = { count: number; resetAt: number };

const globalForRateLimit = globalThis as unknown as {
  __aquaRateLimitStore?: Map<string, Bucket>;
};

const store = globalForRateLimit.__aquaRateLimitStore ?? new Map<string, Bucket>();
if (!globalForRateLimit.__aquaRateLimitStore) {
  globalForRateLimit.__aquaRateLimitStore = store;
}

function cleanup(now: number) {
  if (store.size < 500) return;
  for (const [key, bucket] of store) {
    if (bucket.resetAt <= now) store.delete(key);
  }
}

// ملاحظة: headers() صارت async في Next.js 15/16 — await يعمل أيضًا مع الإصدارات الأقدم
export async function getClientIp(): Promise<string> {
  try {
    const h = await headers();
    const forwarded = h.get('x-forwarded-for');
    if (forwarded) return forwarded.split(',')[0]!.trim();
    return h.get('x-real-ip') || 'unknown';
  } catch {
    return 'unknown';
  }
}

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  cleanup(now);

  const bucket = store.get(key);
  if (!bucket || bucket.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  bucket.count += 1;
  if (bucket.count <= limit) return { allowed: true, retryAfterSeconds: 0 };

  return {
    allowed: false,
    retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
  };
}
