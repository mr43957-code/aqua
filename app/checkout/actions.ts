// app/checkout/actions.ts
'use server';

import { createAdminClient } from '@/lib/supabase/server';
import { createNotification, logActivity } from '@/lib/utils/logger';
import { cartItemsSchema, checkoutCustomerSchema, firstZodError } from '@/lib/utils/validation';
import { checkRateLimit, getClientIp } from '@/lib/utils/rate-limit';
import { escapeHtml, mailRows, sendAdminEmail } from '@/lib/utils/mail';
import { productUnitPrice } from '@/lib/catalog';

// لا نثق بأي سعر أو اسم قادم من العميل — نرسل المعرّفات والكميات فقط.
type CartItemInput = { productId: string; quantity: number };

export type CheckoutResult = { success: boolean; error?: string; orderId?: string };

type ProductRow = {
  id: string;
  name: string;
  price: number | null;
  sale_price: number | null;
  stock_status: string | null;
  is_published: boolean | null;
};

const MAX_TOTAL_QUANTITY = 500;

export async function submitOrderAction(
  customer: { name: string; phone: string; address: string; notes?: string },
  items: CartItemInput[]
): Promise<CheckoutResult> {
  const ip = await getClientIp();
  const limit = checkRateLimit(`checkout:${ip}`, 5, 10 * 60 * 1000);
  if (!limit.allowed) {
    return { success: false, error: `محاولات كثيرة، حاول بعد ${limit.retryAfterSeconds} ثانية` };
  }

  const parsedCustomer = checkoutCustomerSchema.safeParse(customer);
  if (!parsedCustomer.success) {
    return { success: false, error: firstZodError(parsedCustomer.error) };
  }

  const parsedItems = cartItemsSchema.safeParse(items);
  if (!parsedItems.success) {
    return { success: false, error: firstZodError(parsedItems.error) };
  }

  // دمج الكميات لنفس المنتج ثم التحقق من الحد الإجمالي
  const quantityByProduct = new Map<string, number>();
  for (const item of parsedItems.data) {
    quantityByProduct.set(item.productId, (quantityByProduct.get(item.productId) ?? 0) + item.quantity);
  }
  const totalQuantity = [...quantityByProduct.values()].reduce((sum, qty) => sum + qty, 0);
  if (totalQuantity > MAX_TOTAL_QUANTITY) {
    return { success: false, error: 'الكمية الإجمالية كبيرة جداً' };
  }

  try {
    const admin = createAdminClient();
    const ids = [...quantityByProduct.keys()];

    // جلب الأسعار والبيانات الفعلية من قاعدة البيانات
    const { data: products, error: productsError } = await admin
      .from('products')
      .select('id,name,price,sale_price,stock_status,is_published')
      .in('id', ids);

    if (productsError) throw productsError;

    const productMap = new Map<string, ProductRow>(
      ((products ?? []) as ProductRow[]).map((p) => [p.id, p])
    );
    if (productMap.size !== ids.length) {
      return { success: false, error: 'بعض المنتجات غير متاحة، حدّث السلة وحاول مجدداً' };
    }

    const orderItems = ids.map((productId) => {
      const product = productMap.get(productId)!;
      const quantity = quantityByProduct.get(productId)!;
      const unitPrice = productUnitPrice(product);
      return {
        productId,
        name: product.name,
        quantity,
        unitPrice,
        subtotal: Math.round(unitPrice * quantity * 100) / 100,
        unavailable:
          !product.is_published ||
          product.stock_status === 'out_of_stock' ||
          !Number.isFinite(unitPrice) ||
          unitPrice < 0,
      };
    });

    const unavailable = orderItems.find((item) => item.unavailable);
    if (unavailable) {
      return { success: false, error: `المنتج "${unavailable.name}" غير متاح حالياً` };
    }

    const totalAmount = Math.round(orderItems.reduce((sum, i) => sum + i.subtotal, 0) * 100) / 100;
    const cleanCustomer = parsedCustomer.data;

    const { data: order, error: orderError } = await admin
      .from('orders')
      .insert({
        customer_name: cleanCustomer.name,
        customer_phone: cleanCustomer.phone,
        customer_address: cleanCustomer.address,
        notes: cleanCustomer.notes || null,
        status: 'new',
        total_amount: totalAmount,
      })
      .select()
      .single();

    if (orderError || !order) {
      return { success: false, error: 'حدث خطأ أثناء حفظ الطلب، حاول مجدداً' };
    }

    const orderItemsPayload = orderItems.map((i) => ({
      order_id: order.id,
      product_id: i.productId,
      product_name_snapshot: i.name,
      unit_price: i.unitPrice,
      quantity: i.quantity,
      subtotal: i.subtotal,
    }));

    const { error: itemsError } = await admin.from('order_items').insert(orderItemsPayload);
    if (itemsError) {
      // تنظيف الطلب اليتيم حتى لا يظهر طلب بلا عناصر
      await admin.from('orders').delete().eq('id', order.id);
      return { success: false, error: 'حدث خطأ أثناء حفظ عناصر الطلب' };
    }

    // Realtime: insertion into `orders` is picked up automatically by the admin dashboard's
    // RealtimeListener subscription, which plays a sound and refreshes the list immediately.
    await createNotification({
      type: 'order',
      title: `طلب جديد من ${cleanCustomer.name}`,
      message: `${totalAmount} ج.م`,
      link: '/admin/orders',
    });
    await logActivity({
      action: 'طلب جديد من المتجر',
      entityType: 'orders',
      entityId: order.id,
      entityLabel: cleanCustomer.name,
      severity: 'info',
      ipAddress: ip,
    });

    const itemsHtml = orderItems
      .map(
        (i) =>
          `<li>${escapeHtml(i.name)} × ${i.quantity} — ${i.subtotal} جنيه</li>`
      )
      .join('');

    await sendAdminEmail({
      subject: `طلب جديد من ${cleanCustomer.name}`,
      html: `<h2>طلب جديد رقم ${escapeHtml(order.order_number)}</h2><table>${mailRows([
        ['الاسم', cleanCustomer.name],
        ['الهاتف', cleanCustomer.phone],
        ['العنوان', cleanCustomer.address],
        ['ملاحظات', cleanCustomer.notes],
      ])}</table><ul>${itemsHtml}</ul><p><strong>الإجمالي:</strong> ${totalAmount} جنيه</p>`,
    });

    return { success: true, orderId: order.id };
  } catch (err) {
    console.error('[CHECKOUT]', err);
    return { success: false, error: 'حدث خطأ غير متوقع، حاول مجدداً' };
  }
}
