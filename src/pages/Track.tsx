import { useCallback, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { Check, Search, Phone, RotateCcw } from 'lucide-react';
import { ORDER_STATUS_LABEL } from '../types';
import { formatNum, formatPrice } from '../utils/format';
import Breadcrumb from '../components/Breadcrumb';

const STEPS_SHOP = ['received', 'preparing', 'on_the_way', 'delivered'];
const STEPS_DELIVERY = ['received', 'preparing', 'on_the_way', 'delivered', 'returned'];

export default function Track({ id0 }: { id0: string }) {
  const [id, setId] = useState(id0);
  const [phone, setPhone] = useState(() => {
    try {
      const raw = localStorage.getItem('lastPhone') || '';
      if (!raw) return '';
      try {
        const parsed = JSON.parse(raw);
        return typeof parsed === 'string' ? parsed : String(parsed);
      } catch {
        return raw.replace(/^"+|"+$/g, '');
      }
    } catch {
      return '';
    }
  });
  const [o, setO] = useState<any>(null);
  const [err, setErr] = useState('');

  const go = useCallback(async () => {
    setErr('');
    try {
      const r = await fetch(`/api/track/${encodeURIComponent(id.trim())}?phone=${encodeURIComponent(phone.trim())}`);
      const j = await r.json();
      if (!r.ok) throw j.error;
      setO(j);
    } catch (e) {
      setO(null);
      setErr(String(e));
    }
  }, [id, phone]);

  useEffect(() => {
    if (id && phone) go();
  }, []);

  useEffect(() => {
    if (!o) return;
    const s = io();
    s.on('order:status', (e: any) => e.id === o.id && setO((x: any) => ({ ...x, status: e.status })));
    return () => {
      s.close();
    };
  }, [o?.id]);

  const steps = o?.kind === 'delivery' || o?.kind === 'mixed' ? STEPS_DELIVERY : STEPS_SHOP;
  const idx = steps.indexOf(o?.status);

  return (
    <div>
      <Breadcrumb
        darkBanner
        title="تتبّع الطلب"
        subtitle="أدخل كود الطلب ورقم الهاتف لمتابعة الحالة لحظة بلحظة"
        items={[{ label: 'الرئيسية', href: '#' }, { label: 'تتبّع الطلب' }]}
      />

      <div className="max-w-xl mx-auto px-4 py-8 space-y-5">
        <div className="surface-card p-5 space-y-3">
          <input
            className="w-full rounded-[10px] border border-[var(--border-c)] bg-[var(--bg-card)] p-3 text-sm font-bold tracking-wider"
            dir="ltr"
            placeholder="كود الطلب (مثال: K7P9M4X2)"
            value={id}
            onChange={(e) => setId(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''))}
          />
          <input
            className="w-full rounded-[10px] border border-[var(--border-c)] bg-[var(--bg-card)] p-3 text-sm"
            dir="ltr"
            inputMode="tel"
            placeholder="01xxxxxxxxx"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <button
            onClick={go}
            className="rounded-[10px] bg-[#CC8400] hover:bg-[#B37400] text-white px-4 py-3 font-extrabold w-full flex gap-2 justify-center items-center text-sm transition"
          >
            <Search size={18} /> عرض حالة الطلب
          </button>
          {err && <p className="text-xs font-bold text-red-600 bg-red-50 dark:bg-red-950/30 p-2.5 rounded-[10px]">{err}</p>}
        </div>

        {o && (
          <div className="surface-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="font-extrabold text-base" dir="ltr">
                #{o.code || o.id}
              </div>
              <span className="text-xs font-bold bg-[#CC8400]/15 text-[#CC8400] px-3 py-1 rounded-[6px]">
                {ORDER_STATUS_LABEL[o.status] || o.status}
              </span>
            </div>

            {o.status === 'cancelled' ? (
              <div className="text-red-600 font-bold bg-red-50 dark:bg-red-950/30 p-3 rounded-[10px] text-sm">
                تم إلغاء هذا الطلب
              </div>
            ) : (
              <ol className="space-y-2.5">
                {steps.map((s, k) => (
                  <li
                    key={s}
                    className={`flex gap-3 items-center text-sm ${
                      k <= idx ? 'text-emerald-600 font-bold' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 ${
                        k <= idx ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-[var(--border-c)]'
                      }`}
                    >
                      {k <= idx && (s === 'returned' ? <RotateCcw size={12} /> : <Check size={14} />)}
                    </span>
                    <span>{s === 'returned' ? 'تم استرجاع الشيشة للمحل' : ORDER_STATUS_LABEL[s]}</span>
                  </li>
                ))}
              </ol>
            )}

            {(o.delivery_time || o.slot_start) && (
              <div className="text-xs text-[var(--text-muted)] surface-alt p-3 rounded-[10px]">
                موعد التوصيل: {o.delivery_time || `${o.slot_date} الساعة ${o.slot_start}`}
                {o.rental_hours && ` · مدة الإيجار ${formatNum(o.rental_hours)} ساعات`}
              </div>
            )}

            <div className="space-y-1.5 border-t border-[var(--border-c)] pt-3">
              {o.items.map((x: any, k: number) => (
                <div key={k} className="flex justify-between text-xs sm:text-sm">
                  <span>
                    {x.name} × {formatNum(x.qty)}
                  </span>
                  <span className="font-bold">{formatPrice(x.price * x.qty)}</span>
                </div>
              ))}
              <div className="border-t border-[var(--border-c)] pt-2 text-sm flex justify-between">
                <span className="text-[var(--text-muted)]">الشحن {formatPrice(o.ship)}</span>
                <b className="text-[#CC8400]">الإجمالي {formatPrice(o.total)}</b>
              </div>
            </div>

            {o.branch && (
              <div className="rounded-[10px] surface-alt p-3 text-xs flex items-center justify-between border border-[var(--border-c)]">
                <span className="font-bold">{o.branch.name}</span>
                <a href={`tel:${o.branch.phone}`} dir="ltr" className="font-bold text-[#CC8400] flex items-center gap-1">
                  <Phone size={13} /> {o.branch.phone}
                </a>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
