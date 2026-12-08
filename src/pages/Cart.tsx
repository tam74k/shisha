import { useState } from 'react';
import { ShoppingBag, X, Tag } from 'lucide-react';
import { CartEntry, Rig, Zone } from '../types';
import { api, formatNum, formatPrice } from '../utils/format';
import Breadcrumb from '../components/Breadcrumb';
import QtyStepper from '../components/QtyStepper';

export const rigPrice = (r: Rig) =>
  r.flavor.price + r.head.price + r.addons.reduce((a, p) => a + p.price, 0);

export default function CartPage({
  mode,
  setMode,
  shopCart,
  rigs,
  zone,
  coupon,
  onApplyCoupon,
  onUpdateShopQty,
  onRemoveShopItem,
  onRemoveRig,
}: {
  mode: 'shop' | 'delivery';
  setMode: (m: 'shop' | 'delivery') => void;
  shopCart: CartEntry[];
  rigs: Rig[];
  zone: Zone | null;
  coupon: { code: string; discount: number; label: string } | null;
  onApplyCoupon: (c: { code: string; discount: number; label: string } | null) => void;
  onUpdateShopQty: (idx: number, qty: number) => void;
  onRemoveShopItem: (idx: number) => void;
  onRemoveRig: (idx: number) => void;
}) {
  const [couponInput, setCouponInput] = useState(coupon?.code || '');
  const [couponErr, setCouponErr] = useState('');

  const sub =
    mode === 'shop'
      ? shopCart.reduce((a, it) => a + it.product.price * it.qty, 0)
      : rigs.reduce((a, r) => a + rigPrice(r), 0);

  const count = mode === 'shop' ? shopCart.reduce((a, it) => a + it.qty, 0) : rigs.length;
  const ship = zone ? zone.ship_fee : null;
  const tax = 0;
  const discount = coupon ? coupon.discount : 0;
  const finalTotal = Math.max(0, sub - discount) + (ship ?? 0) + tax;

  const minOrder = mode === 'delivery' && zone ? zone.min_order : 0;
  const disabledReason =
    count === 0
      ? 'الحقيبة فارغة'
      : minOrder > 0 && sub < minOrder
      ? `أضف ${formatPrice(minOrder - sub)} للوصول إلى الحد الأدنى`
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

  return (
    <div>
      <Breadcrumb
        darkBanner
        title="السلة"
        subtitle="راجع طلبك قبل إتمام عملية الشراء"
        items={[{ label: 'الرئيسية', href: '#' }, { label: 'السلة' }]}
      />

      <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
        {/* Kind Switcher (One kind per order rule) */}
        <div className="flex flex-wrap items-center justify-between gap-3 surface-card p-3">
          <span className="text-xs font-bold text-[var(--text-muted)]">
            نوع واحد في الطلب الواحد (متجر أو شيشة جاهزة):
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setMode('shop')}
              className={`px-4 py-2 rounded-[10px] text-xs font-bold border transition ${
                mode === 'shop'
                  ? 'bg-[#CC8400] text-white border-[#CC8400]'
                  : 'border-[var(--border-c)]'
              }`}
            >
              سلة المتجر ({formatNum(shopCart.reduce((a, x) => a + x.qty, 0))})
            </button>
            <button
              type="button"
              onClick={() => setMode('delivery')}
              className={`px-4 py-2 rounded-[10px] text-xs font-bold border transition ${
                mode === 'delivery'
                  ? 'bg-[#CC8400] text-white border-[#CC8400]'
                  : 'border-[var(--border-c)]'
              }`}
            >
              شيشة جاهزة ({formatNum(rigs.length)})
            </button>
          </div>
        </div>

        {count === 0 ? (
          <div className="surface-card p-12 text-center space-y-3">
            <ShoppingBag size={42} className="mx-auto text-gray-300" />
            <p className="font-extrabold">السلة فارغة حالياً</p>
            <a
              href={mode === 'shop' ? '#shop' : '#delivery'}
              className="inline-block rounded-[10px] bg-[#CC8400] text-white px-6 py-2.5 text-sm font-bold"
            >
              {mode === 'shop' ? 'العودة إلى المتجر' : 'تكوين شيشة جاهزة'}
            </a>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            {/* Right: Item Cards */}
            <div className="lg:col-span-2 space-y-3">
              {mode === 'shop'
                ? shopCart.map((it, idx) => (
                    <div key={idx} className="surface-card p-4 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-4 min-w-0">
                        <img
                          src={it.product.image || '/images/shisha-stainless.svg'}
                          alt={it.product.name}
                          className="w-20 h-20 rounded-[12px] object-cover bg-[#0F172A] shrink-0"
                        />
                        <div className="min-w-0 space-y-1">
                          <a href={`#product-${it.product.id}`} className="font-extrabold text-sm sm:text-base hover:text-[#CC8400] block truncate">
                            {it.product.name}
                          </a>
                          {it.options && Object.keys(it.options).length > 0 && (
                            <div className="text-xs text-[var(--text-muted)]">
                              {Object.entries(it.options)
                                .map(([k, v]) => `${k}: ${v}`)
                                .join(' · ')}
                            </div>
                          )}
                          <div className="pt-1">
                            <QtyStepper
                              compact
                              value={it.qty}
                              max={it.product.stock}
                              onChange={(n) => onUpdateShopQty(idx, n)}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-extrabold text-sm sm:text-base text-[#CC8400]">
                          {formatPrice(it.product.price * it.qty)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onRemoveShopItem(idx)}
                          aria-label="حذف"
                          className="w-8 h-8 rounded-[8px] text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 flex items-center justify-center transition"
                        >
                          <X size={18} />
                        </button>
                      </div>
                    </div>
                  ))
                : rigs.map((r, idx) => (
                    <div key={idx} className="surface-card p-4 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-4 min-w-0">
                        <img
                          src={r.flavor.image || '/images/flavor-apple.svg'}
                          alt={r.flavor.name}
                          className="w-20 h-20 rounded-[12px] object-cover bg-[#0F172A] shrink-0"
                        />
                        <div className="space-y-1 min-w-0">
                          <div className="font-extrabold text-sm sm:text-base">
                            شيشة #{formatNum(idx + 1)}: {r.flavor.name}
                          </div>
                          <div className="text-xs text-[var(--text-muted)]">
                            {r.head.name} · إيجار {formatNum(r.hours)} ساعات
                            {r.addons.length > 0 && ` · ${r.addons.map((a) => a.name).join('، ')}`}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-extrabold text-sm sm:text-base text-[#CC8400]">
                          {formatPrice(rigPrice(r))}
                        </span>
                        <button
                          type="button"
                          onClick={() => onRemoveRig(idx)}
                          aria-label="حذف"
                          className="w-8 h-8 rounded-[8px] text-red-600 hover:bg-red-50 flex items-center justify-center transition"
                        >
                          <X size={18} />
                        </button>
                      </div>
                    </div>
                  ))}
            </div>

            {/* Left: Order Summary Card */}
            <div className="surface-card p-5 space-y-4">
              <h2 className="text-lg font-extrabold">ملخص الطلب</h2>

              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-[var(--text-muted)]">الإجمالي قبل الشحن</span>
                  <span className="font-bold">{formatPrice(sub)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-muted)]">تقدير الشحن</span>
                  <span className="font-bold">
                    {ship !== null ? formatPrice(ship) : 'يُحسب عند اختيار المنطقة'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-muted)]">الضريبة</span>
                  <span className="font-bold">{formatPrice(tax)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-emerald-600 font-bold">
                    <span>الخصم ({coupon?.code})</span>
                    <span>− {formatPrice(discount)}</span>
                  </div>
                )}
              </div>

              <div className="border-t border-[var(--border-c)] pt-3 flex justify-between items-baseline">
                <span className="font-extrabold text-base">الإجمالي النهائي</span>
                <span className="font-extrabold text-xl text-[#CC8400]">{formatPrice(finalTotal)}</span>
              </div>

              {/* Coupon Input (1 coupon per order) */}
              <div className="space-y-1.5 pt-1">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                    <input
                      type="text"
                      dir="ltr"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="كود الخصم (MAZAG10)"
                      className="w-full rounded-[10px] border border-[var(--border-c)] bg-[var(--bg-card)] pr-8 pl-3 py-2 text-xs font-bold"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={applyCoupon}
                    className="rounded-[10px] border border-[#CC8400] text-[#CC8400] hover:bg-[#CC8400] hover:text-white px-4 py-2 text-xs font-bold transition"
                  >
                    تطبيق
                  </button>
                </div>
                {couponErr && <p className="text-xs text-red-600 font-bold">{couponErr}</p>}
              </div>

              {disabledReason ? (
                <button
                  type="button"
                  disabled
                  className="w-full rounded-[12px] bg-gray-300 dark:bg-gray-700 text-gray-600 dark:text-gray-300 py-3.5 text-sm font-extrabold cursor-not-allowed"
                >
                  {disabledReason}
                </button>
              ) : (
                <a
                  href="#checkout"
                  className="block w-full text-center rounded-[12px] bg-[#CC8400] hover:bg-[#B37400] text-white py-3.5 text-sm font-extrabold transition"
                >
                  إتمام الطلب
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
