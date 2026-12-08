import { useState } from 'react';
import { Check, ShieldCheck } from 'lucide-react';
import { CartEntry, Rig, Zone } from '../types';
import { api, formatNum, formatPrice } from '../utils/format';
import Breadcrumb from '../components/Breadcrumb';
import { rigPrice } from './Cart';

export default function Checkout({
  mode,
  shopCart,
  rigs,
  zones,
  zone,
  onSelectZone,
  coupon,
  onApplyCoupon,
  onOrderSuccess,
}: {
  mode: 'shop' | 'delivery';
  shopCart: CartEntry[];
  rigs: Rig[];
  zones: Zone[];
  zone: Zone | null;
  onSelectZone: (z: Zone | null) => void;
  coupon: { code: string; discount: number; label: string } | null;
  onApplyCoupon: (c: { code: string; discount: number; label: string } | null) => void;
  onOrderSuccess: (code: string, phone: string) => void;
}) {
  const defaultLater = () => {
    const now = new Date();
    const later = new Date(now.getTime() + 2 * 3600000);
    return {
      day: (later.getDate() !== now.getDate() ? 'tomorrow' : 'today') as 'today' | 'tomorrow',
      time: `${String(later.getHours()).padStart(2, '0')}:${String(later.getMinutes()).padStart(2, '0')}`,
    };
  };
  const initLater = defaultLater();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [deliveryWhen, setDeliveryWhen] = useState<'now' | 'later'>('now');
  const [deliveryDay, setDeliveryDay] = useState<'today' | 'tomorrow'>(initLater.day);
  const [deliveryTime, setDeliveryTime] = useState(initLater.time);
  const [couponInput, setCouponInput] = useState(coupon?.code || '');
  const [couponErr, setCouponErr] = useState('');
  const [ageOk, setAgeOk] = useState(false);
  const [activeSection, setActiveSection] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState('');

  const sub =
    mode === 'shop'
      ? shopCart.reduce((a, it) => a + it.product.price * it.qty, 0)
      : rigs.reduce((a, r) => a + rigPrice(r), 0);
  const count = mode === 'shop' ? shopCart.reduce((a, it) => a + it.qty, 0) : rigs.length;
  const ship = zone ? zone.ship_fee : 0;
  const tax = 0;
  const discount = coupon ? coupon.discount : 0;
  const total = Math.max(0, sub - discount) + ship + tax;

  const minOrder = mode === 'delivery' && zone ? zone.min_order : 0;
  const blockedReason =
    count === 0
      ? 'الحقيبة فارغة'
      : !zone
      ? 'اختر منطقة التوصيل أولاً'
      : minOrder > 0 && sub < minOrder
      ? `أضف ${formatPrice(minOrder - sub)} للوصول إلى الحد الأدنى`
      : !ageOk
      ? 'يجب تأكيد بلوغ السن القانونية (١٨+)'
      : '';

  const applyCoupon = async () => {
    setCouponErr('');
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      onApplyCoupon(null);
      return;
    }
    try {
      const res = await api('/coupon/' + encodeURIComponent(code));
      const disc = res.type === 'percent' ? Math.round((sub * res.value) / 100) : Math.min(sub, res.value);
      onApplyCoupon({ code: res.code, discount: disc, label: res.label });
    } catch (e) {
      setCouponErr(String(e));
    }
  };

  const buildItems = () => {
    const map: Record<number, number> = {};
    if (mode === 'shop') {
      shopCart.forEach((it) => (map[it.product.id] = (map[it.product.id] || 0) + it.qty));
    } else {
      rigs.forEach((r) => [r.flavor, r.head, ...r.addons].forEach((p) => (map[p.id] = (map[p.id] || 0) + 1)));
    }
    return Object.entries(map).map(([id, qty]) => ({ id: +id, qty }));
  };

  const submit = async () => {
    setErr('');
    setSubmitting(true);
    try {
      const customerName = `${firstName} ${lastName}`.trim() || 'عميل';
      const res = await api('/orders', {
        method: 'POST',
        body: JSON.stringify({
          kind: mode,
          customer_name: customerName,
          phone,
          zone_id: zone?.id,
          delivery_when: deliveryWhen,
          delivery_day: deliveryDay,
          delivery_time: deliveryTime,
          address,
          rental_hours: mode === 'delivery' ? rigs[0]?.hours || 4 : undefined,
          coupon_code: coupon?.code || undefined,
          age_ok: ageOk,
          items: buildItems(),
        }),
      });
      onOrderSuccess(res.code, phone);
    } catch (e) {
      setErr(String(e));
    } finally {
      setSubmitting(false);
    }
  };

  const sections = [
    [1, 'العنوان'],
    [2, 'المنطقة والشحن'],
    [3, 'الدفع'],
    [4, 'المراجعة'],
  ] as const;

  return (
    <div>
      <Breadcrumb
        darkBanner
        title="إتمام الطلب"
        subtitle="صفحة واحدة مبسطة لمراجعة بياناتك وتأكيد الطلب"
        items={[
          { label: 'الرئيسية', href: '#' },
          { label: 'السلة', href: '#cart' },
          { label: 'إتمام الطلب' },
        ]}
      />

      <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        {/* Numbered Section Circles (Single-page section headers) */}
        <div className="grid grid-cols-4 gap-2">
          {sections.map(([num, label]) => {
            const active = activeSection === num;
            return (
              <button
                key={num}
                type="button"
                onClick={() => {
                  setActiveSection(num);
                  document.getElementById(`sec-${num}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }}
                className="flex flex-col items-center gap-1.5 text-center"
              >
                <span
                  className={`w-9 h-9 rounded-full font-extrabold text-sm flex items-center justify-center transition ${
                    active
                      ? 'bg-[#CC8400] text-white shadow-sm'
                      : 'bg-gray-200 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                  }`}
                >
                  {formatNum(num)}
                </span>
                <span className={`text-xs font-bold ${active ? 'text-[#CC8400]' : 'text-[var(--text-muted)]'}`}>
                  {label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Single Big White Card */}
        <div className="surface-card p-6 sm:p-8 space-y-8">
          {/* Section 1: العنوان */}
          <section id="sec-1" onFocus={() => setActiveSection(1)} className="space-y-4">
            <div className="flex items-center gap-2.5 border-b border-[var(--border-c)] pb-2.5">
              <span className="w-7 h-7 rounded-full bg-[#CC8400] text-white text-xs font-extrabold flex items-center justify-center">
                ١
              </span>
              <h2 className="text-lg font-extrabold">العنوان والبيانات</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1.5">الاسم الأول</label>
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="الاسم الأول"
                  className="w-full rounded-[10px] border border-[var(--border-c)] bg-[var(--bg-card)] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1.5">الاسم الأخير</label>
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="الاسم الأخير"
                  className="w-full rounded-[10px] border border-[var(--border-c)] bg-[var(--bg-card)] px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">العنوان التفصيلي</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="الحي، الشارع، رقم العقار، الدور، الشقة، علامة مميزة"
                className="w-full rounded-[10px] border border-[var(--border-c)] bg-[var(--bg-card)] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">رقم الهاتف</label>
              <input
                type="tel"
                dir="ltr"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01xxxxxxxxx"
                className="w-full rounded-[10px] border border-[var(--border-c)] bg-[var(--bg-card)] px-3.5 py-2.5 text-sm"
              />
            </div>
          </section>

          {/* Section 2: المنطقة والشحن */}
          <section id="sec-2" onFocus={() => setActiveSection(2)} className="space-y-4">
            <div className="flex items-center gap-2.5 border-b border-[var(--border-c)] pb-2.5">
              <span className="w-7 h-7 rounded-full bg-[#CC8400] text-white text-xs font-extrabold flex items-center justify-center">
                ٢
              </span>
              <h2 className="text-lg font-extrabold">المنطقة والشحن</h2>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">منطقة التوصيل</label>
              <select
                value={zone?.id || ''}
                onChange={(e) => onSelectZone(zones.find((z) => z.id === +e.target.value) || null)}
                className="w-full rounded-[10px] border border-[var(--border-c)] bg-[var(--bg-card)] px-3.5 py-2.5 text-sm font-bold"
              >
                <option value="">اختر المنطقة</option>
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name} — الشحن {formatPrice(z.ship_fee)}
                    {mode === 'delivery' && z.min_order > 0 ? ` (الحد الأدنى ${formatPrice(z.min_order)})` : ''}
                  </option>
                ))}
              </select>
            </div>

            {mode === 'delivery' && (
              <div className="space-y-2.5">
                <label className="block text-xs font-bold">وقت التوصيل المناسب</label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setDeliveryWhen('now')}
                    className={`py-2.5 px-3 rounded-[10px] text-xs font-bold border transition ${
                      deliveryWhen === 'now'
                        ? 'border-[#CC8400] bg-[#CC8400]/10 text-[#CC8400]'
                        : 'border-[var(--border-c)]'
                    }`}
                  >
                    الآن (توصيل فوري)
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeliveryWhen('later')}
                    className={`py-2.5 px-3 rounded-[10px] text-xs font-bold border transition ${
                      deliveryWhen === 'later'
                        ? 'border-[#CC8400] bg-[#CC8400]/10 text-[#CC8400]'
                        : 'border-[var(--border-c)]'
                    }`}
                  >
                    لاحقاً (تحديد موعد)
                  </button>
                </div>
                {deliveryWhen === 'later' && (
                  <div className="surface-alt rounded-[12px] p-3 space-y-2.5 border border-[var(--border-c)]">
                    <div className="grid grid-cols-2 gap-2">
                      {([
                        ['today', 'اليوم'],
                        ['tomorrow', 'غداً (اليوم التالي)'],
                      ] as const).map(([d, label]) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setDeliveryDay(d)}
                          className={`py-1.5 rounded-[8px] text-xs font-bold border ${
                            deliveryDay === d
                              ? 'bg-[#CC8400] text-white border-[#CC8400]'
                              : 'border-[var(--border-c)] bg-[var(--bg-card)]'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">اختر الساعة:</span>
                      <input
                        type="time"
                        dir="ltr"
                        value={deliveryTime}
                        onChange={(e) => setDeliveryTime(e.target.value)}
                        className="rounded-[8px] border border-[var(--border-c)] bg-[var(--bg-card)] px-2.5 py-1.5 text-sm font-bold"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Section 3: الدفع */}
          <section id="sec-3" onFocus={() => setActiveSection(3)} className="space-y-4">
            <div className="flex items-center gap-2.5 border-b border-[var(--border-c)] pb-2.5">
              <span className="w-7 h-7 rounded-full bg-[#CC8400] text-white text-xs font-extrabold flex items-center justify-center">
                ٣
              </span>
              <h2 className="text-lg font-extrabold">الدفع وكود الخصم</h2>
            </div>

            <div className="rounded-[12px] border border-[#CC8400] bg-[#CC8400]/5 p-3.5 flex items-center justify-between">
              <span className="text-sm font-extrabold">الدفع نقداً عند الاستلام</span>
              <Check size={18} className="text-[#CC8400]" />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">كود خصم (كود واحد فقط لكل طلب)</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  dir="ltr"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="MAZAG10"
                  className="flex-1 rounded-[10px] border border-[var(--border-c)] bg-[var(--bg-card)] px-3.5 py-2 text-xs font-bold"
                />
                <button
                  type="button"
                  onClick={applyCoupon}
                  className="rounded-[10px] border border-[#CC8400] text-[#CC8400] hover:bg-[#CC8400] hover:text-white px-4 py-2 text-xs font-bold transition"
                >
                  تطبيق
                </button>
              </div>
              {couponErr && <p className="text-xs text-red-600 font-bold mt-1">{couponErr}</p>}
            </div>

            <label className="flex items-center gap-2.5 text-xs sm:text-sm font-bold surface-alt p-3 rounded-[10px] border border-[var(--border-c)] cursor-pointer">
              <input
                type="checkbox"
                checked={ageOk}
                onChange={(e) => setAgeOk(e.target.checked)}
                className="w-4 h-4 accent-[#CC8400]"
              />
              <ShieldCheck size={17} className="text-[#CC8400] shrink-0" />
              <span>أؤكد أن عمري ١٨ عاماً أو أكثر</span>
            </label>
          </section>

          {/* Section 4: المراجعة */}
          <section id="sec-4" onFocus={() => setActiveSection(4)} className="space-y-4">
            <div className="flex items-center gap-2.5 border-b border-[var(--border-c)] pb-2.5">
              <span className="w-7 h-7 rounded-full bg-[#CC8400] text-white text-xs font-extrabold flex items-center justify-center">
                ٤
              </span>
              <h2 className="text-lg font-extrabold">المراجعة النهائية</h2>
            </div>

            <div className="surface-alt rounded-[12px] p-4 space-y-2 text-sm border border-[var(--border-c)]">
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">الإجمالي قبل الشحن</span>
                <span className="font-bold">{formatPrice(sub)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-600 font-bold">
                  <span>الخصم ({coupon?.code})</span>
                  <span>− {formatPrice(discount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">الشحن ({zone?.name || 'غير محددة'})</span>
                <span className="font-bold">{zone ? formatPrice(ship) : '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">الضريبة</span>
                <span className="font-bold">{formatPrice(tax)}</span>
              </div>
              <div className="border-t border-[var(--border-c)] pt-2.5 flex justify-between items-baseline">
                <span className="font-extrabold text-base">الإجمالي النهائي</span>
                <span className="font-extrabold text-xl text-[#CC8400]">{formatPrice(total)}</span>
              </div>
            </div>

            {err && <p className="text-xs font-bold text-red-600 bg-red-50 dark:bg-red-950/30 p-3 rounded-[10px]">{err}</p>}

            <button
              type="button"
              disabled={submitting || !!blockedReason}
              onClick={submit}
              className="w-full rounded-[12px] bg-[#CC8400] hover:bg-[#B37400] disabled:bg-gray-300 dark:disabled:bg-gray-700 disabled:text-gray-600 text-white py-4 text-sm font-extrabold transition"
            >
              {submitting ? 'جاري تأكيد الطلب...' : blockedReason || `تأكيد الطلب · ${formatPrice(total)}`}
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
