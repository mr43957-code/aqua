// app/track/TrackClient.tsx — Client Component فقط
'use client';
import { useState } from 'react';
import { Search, Package, Clock, CheckCircle, Truck, XCircle, AlertCircle } from 'lucide-react';

const STATUS_MAP: Record<string, { label: string; labelEn: string; color: string; icon: React.ReactNode; step: number }> = {
  new:        { label: 'تم استلام الطلب', labelEn: 'Order received', color: 'bg-blue-500',   icon: <Package className="w-5 h-5" />,     step: 1 },
  processing: { label: 'قيد المعالجة',    labelEn: 'Processing',     color: 'bg-yellow-500', icon: <Clock className="w-5 h-5" />,       step: 2 },
  shipped:    { label: 'تم الشحن',        labelEn: 'Shipped',        color: 'bg-purple-500', icon: <Truck className="w-5 h-5" />,       step: 3 },
  completed:  { label: 'مكتمل',          labelEn: 'Completed',      color: 'bg-green-500',  icon: <CheckCircle className="w-5 h-5" />, step: 4 },
  cancelled:  { label: 'ملغي',           labelEn: 'Cancelled',      color: 'bg-red-500',    icon: <XCircle className="w-5 h-5" />,     step: 0 },
};
const STEPS = ['new', 'processing', 'shipped', 'completed'];

export default function TrackClient({ locale = 'ar' }: { locale?: 'ar' | 'en' }) {
  const isEn = locale === 'en';
  const [orderNumber, setOrderNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [order, setOrder]   = useState<any>(null);
  const [error, setError]   = useState('');
  const [loading, setLoading] = useState(false);

  const search = async () => {
    if (!orderNumber.trim() || !phone.trim()) {
      setError(isEn ? 'Please enter both the order number and phone number.' : 'يرجى إدخال رقم الطلب ورقم الهاتف معًا.');
      return;
    }
    setLoading(true); setError(''); setOrder(null);
    try {
      const res = await fetch('/api/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderNumber: orderNumber.trim(), phone: phone.trim() }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json?.error || (isEn ? 'Order not found. Check the order number and phone number.' : 'لم يُعثر على طلب. تأكد من رقم الطلب ورقم الهاتف.'));
      } else {
        setOrder(json.order);
      }
    } catch {
      setError(isEn ? 'Could not reach the server. Please try again.' : 'تعذّر الاتصال بالخادم، حاول مرة أخرى.');
    } finally {
      setLoading(false);
    }
  };

  const status = order ? (STATUS_MAP[order.status] ?? STATUS_MAP.new) : null;

  return (
    <div className="max-w-2xl mx-auto w-full px-4 py-12">
      <div className="text-center mb-8">
        <div className="w-16 h-16 bg-primary-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <Package className="w-8 h-8 text-primary-600" />
        </div>
        <h1 className="text-2xl font-bold text-gray-900">{isEn ? 'Track your order' : 'تتبع طلبك'}</h1>
        <p className="text-gray-500 mt-1 text-sm">{isEn ? 'Enter your order number and phone number to see the order status' : 'أدخل رقم الطلب ورقم الهاتف لمعرفة حالة طلبك'}</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-2 mb-8">
        <label htmlFor="track-order-number" className="sr-only">{isEn ? 'Order number' : 'رقم الطلب'}</label>
        <input id="track-order-number" value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && search()}
          placeholder={isEn ? 'Order number (ORD-...)' : 'رقم الطلب (ORD-...)'}
          autoComplete="off"
          className="flex-1 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
        <label htmlFor="track-phone" className="sr-only">{isEn ? 'Phone number' : 'رقم الهاتف'}</label>
        <input id="track-phone" value={phone} onChange={(e) => setPhone(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && search()}
          placeholder={isEn ? 'Phone number' : 'رقم الهاتف'}
          inputMode="tel"
          autoComplete="tel"
          className="flex-1 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
        <button onClick={search} disabled={loading} aria-label={isEn ? 'Track order' : 'تتبع الطلب'}
          className="bg-primary-600 hover:bg-primary-700 text-white px-5 py-3 rounded-xl transition disabled:opacity-60 flex items-center justify-center gap-2">
          {loading
            ? <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            : <Search className="w-5 h-5" />}
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 flex items-center gap-3 mb-6">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <p className="text-sm">{error}</p>
        </div>
      )}

      {order && status && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className={`${status.color} text-white p-5`}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-white/70 text-xs mb-0.5">{isEn ? 'Order number' : 'رقم الطلب'}</p>
                <p className="font-bold text-xl">{order.order_number}</p>
              </div>
              <div className="flex items-center gap-2 bg-white/20 px-3 py-1.5 rounded-full text-sm font-semibold">
                {status.icon} {isEn ? status.labelEn : status.label}
              </div>
            </div>
          </div>

          {order.status !== 'cancelled' && (
            <div className="p-5 border-b">
              <div className="flex items-start justify-between relative">
                <div className="absolute top-4 left-4 right-4 h-0.5 bg-gray-100 z-0" />
                {STEPS.map((st, idx) => {
                  const info = STATUS_MAP[st];
                  const done   = status.step > idx + 1;
                  const active = status.step === idx + 1;
                  return (
                    <div key={st} className="flex flex-col items-center gap-1.5 z-10 flex-1">
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center border-2 text-sm ${done ? 'bg-green-500 border-green-500 text-white' : active ? `${info.color} border-transparent text-white` : 'bg-white border-gray-200 text-gray-300'}`}>
                        {done ? <CheckCircle className="w-5 h-5" /> : info.icon}
                      </div>
                      <span className={`text-xs font-medium text-center leading-tight ${active ? 'text-primary-700' : done ? 'text-green-600' : 'text-gray-300'}`}>
                        {isEn ? info.labelEn : info.label}                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="p-5 space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="bg-gray-50 rounded-xl p-3"><p className="text-gray-400 text-xs mb-1">{isEn ? 'Customer' : 'العميل'}</p><p className="font-semibold">{order.customer_name}</p></div>
              <div className="bg-gray-50 rounded-xl p-3"><p className="text-gray-400 text-xs mb-1">{isEn ? 'Date' : 'التاريخ'}</p><p className="font-semibold">{new Date(order.created_at).toLocaleDateString(isEn ? 'en-GB' : 'ar-EG')}</p></div>
              <div className="bg-gray-50 rounded-xl p-3 col-span-2"><p className="text-gray-400 text-xs mb-1">{isEn ? 'Delivery address' : 'عنوان التوصيل'}</p><p className="font-semibold">{order.customer_address}</p></div>
            </div>
            {order.items?.length > 0 && (
              <div className="border rounded-xl overflow-hidden">
                {order.items.map((item: any) => (
                  <div key={item.id} className="flex justify-between px-4 py-2.5 border-b last:border-0 text-sm">
                    <span className="text-gray-700">{item.product_name_snapshot} × {item.quantity}</span>
                    <span className="font-semibold">{item.subtotal} {isEn ? 'EGP' : 'ج.م'}</span>
                  </div>
                ))}
                <div className="flex justify-between px-4 py-3 bg-primary-50 font-bold text-sm">
                  <span>{isEn ? 'Total' : 'الإجمالي'}</span>
                  <span className="text-primary-700">{order.total_amount} {isEn ? 'EGP' : 'ج.م'}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
