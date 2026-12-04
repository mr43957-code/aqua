// app/api/revalidate/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { timingSafeEqual } from 'crypto';

const MAX_TAG = 100;
const MAX_PATH = 200;
const TAG_RE = /^[A-Za-z0-9:_-]{1,100}$/;

function safeEqual(a: string, b: string): boolean {
  const aBuf = Buffer.from(a);
  const bBuf = Buffer.from(b);
  if (aBuf.length !== bBuf.length) return false;
  return timingSafeEqual(aBuf, bBuf);
}

export async function POST(request: NextRequest) {
  const expected = process.env.REVALIDATE_SECRET;
  if (!expected) {
    // لا نقبل أي طلب إذا لم يُضبط السر — تجنّب مقارنة مع undefined
    return NextResponse.json({ error: 'إعادة التحقق غير مهيّأة' }, { status: 503 });
  }

  const provided =
    request.headers.get('x-revalidate-secret') ||
    request.nextUrl.searchParams.get('secret') ||
    '';

  if (!provided || !safeEqual(provided, expected)) {
    return NextResponse.json({ error: 'غير مخوّل' }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'جسم الطلب غير صالح' }, { status: 400 });
  }
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'جسم الطلب غير صالح' }, { status: 400 });
  }

  const tag = typeof body.tag === 'string' ? body.tag.trim() : '';
  const pathToRevalidate = typeof body.path === 'string' ? body.path.trim() : '';

  if (tag && !TAG_RE.test(tag)) {
    return NextResponse.json({ error: 'وسم غير صالح' }, { status: 400 });
  }
  if (pathToRevalidate) {
    if (
      !pathToRevalidate.startsWith('/') ||
      pathToRevalidate.startsWith('//') ||
      pathToRevalidate.length > MAX_PATH
    ) {
      return NextResponse.json({ error: 'مسار غير صالح' }, { status: 400 });
    }
  }

  if (tag) revalidateTag(tag);
  if (pathToRevalidate) revalidatePath(pathToRevalidate);
  if (!tag && !pathToRevalidate) revalidatePath('/', 'layout');

  return NextResponse.json({ revalidated: true, now: Date.now() });
}
