// app/api/track/route.ts
// تتبع الطلب من جهة الخادم: يتطلب رقم الطلب + رقم الهاتف معًا،
// ويعيد حقولًا محدودة فقط حتى لا تُكشف بيانات العملاء بالاعتماد على الهاتف وحده.
import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { checkRateLimit, getClientIp } from '@/lib/utils/rate-limit';

const MAX_BODY_BYTES = 4 * 1024;

function digitsOnly(value: string): string {
  return value.replace(/\D/g, '');
}

function normalizeOrderNumber(value: string): string {
  return value.trim().toUpperCase().slice(0, 60);
}

export async function POST(request: NextRequest) {
  const ip = await getClientIp();
  const limit = checkRateLimit(`track:${ip}`, 15, 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `محاولات كثيرة، حاول بعد ${limit.retryAfterSeconds} ثانية` },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    );
  }

  const contentLength = Number(request.headers.get('content-length') || 0);
  if (contentLength > MAX_BODY_BYTES) {
    return NextResponse.json({ error: 'طلب غير صالح' }, { status: 413 });
  }

  let body: { orderNumber?: unknown; phone?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'طلب غير صالح' }, { status: 400 });
  }

  const orderNumber = normalizeOrderNumber(String(body.orderNumber ?? ''));
  const phone = digitsOnly(String(body.phone ?? '')).slice(0, 20);

  if (orderNumber.length < 3 || phone.length < 8) {
    return NextResponse.json(
      { error: 'يرجى إدخال رقم الطلب ورقم الهاتف بشكل صحيح' },
      { status: 400 }
    );
  }

  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from('orders')
      .select(
        'order_number, status, customer_name, customer_phone, customer_address, created_at, total_amount, items:order_items(product_name_snapshot, quantity, subtotal)'
      )
      .eq('order_number', orderNumber)
      .limit(1)
      .maybeSingle();

    if (error || !data) {
      return NextResponse.json({ error: 'لم يُعثر على طلب مطابق.' }, { status: 404 });
    }

    const storedPhone = digitsOnly(String(data.customer_phone ?? ''));
    const matches =
      storedPhone === phone ||
      (storedPhone.length >= 10 && phone.length >= 10 && storedPhone.slice(-10) === phone.slice(-10));

    if (!matches) {
      return NextResponse.json({ error: 'لم يُعثر على طلب مطابق.' }, { status: 404 });
    }

    return NextResponse.json({
      order: {
        order_number: data.order_number,
        status: data.status,
        customer_name: data.customer_name,
        customer_address: data.customer_address,
        created_at: data.created_at,
        total_amount: data.total_amount,
        items: Array.isArray(data.items)
          ? data.items.map((item: { product_name_snapshot?: string; quantity?: number; subtotal?: number }) => ({
              product_name_snapshot: item.product_name_snapshot,
              quantity: item.quantity,
              subtotal: item.subtotal,
            }))
          : [],
      },
    });
  } catch {
    return NextResponse.json({ error: 'تعذّر جلب الطلب، حاول لاحقًا.' }, { status: 500 });
  }
}
