import { useState } from 'react';
import { Clock, Flame, MapPin, Trash2 } from 'lucide-react';
import { Product, Rig, Zone } from '../types';
import { formatNum, formatPrice } from '../utils/format';
import Breadcrumb from '../components/Breadcrumb';
import { rigPrice } from './Cart';

export default function DeliveryPage({
  products,
  zones,
  zone,
  onSelectZone,
  rigs,
  onAddRig,
  onRemoveRig,
  onProceedToCheckout,
}: {
  products: Product[];
  zones: Zone[];
  zone: Zone | null;
  onSelectZone: (z: Zone | null) => void;
  rigs: Rig[];
  onAddRig: (r: Rig) => void;
  onRemoveRig: (idx: number) => void;
  onProceedToCheckout: () => void;
}) {
  const flavors = products.filter((p) => p.kind === 'delivery');
  const heads = products.filter((p) => p.kind === 'head');
  const addons = products.filter((p) => p.kind === 'addon');

  const [fl, setFl] = useState(0);
  const [hd, setHd] = useState(heads[0]?.id || 0);
  const [ad, setAd] = useState<number[]>([]);
  const [hours, setHours] = useState(4);

  const selFl = flavors.find((p) => p.id === fl);
  const selHd = heads.find((p) => p.id === hd) || heads[0];
  const selAds = addons.filter((p) => ad.includes(p.id));
  const draftPrice = (selFl?.price || 0) + (selHd?.price || 0) + selAds.reduce((a, p) => a + p.price, 0);

  const sub = rigs.reduce((a, r) => a + rigPrice(r), 0);
  const minOrder = zone ? zone.min_order : 0;
  const blockedReason =
    rigs.length === 0
      ? 'الحقيبة فارغة'
      : minOrder > 0 && sub < minOrder
      ? `أضف ${formatPrice(minOrder - sub)} للوصول إلى الحد الأدنى`
      : '';

  return (
    <div>
      <Breadcrumb
        darkBanner
        title="شيشة جاهزة دليفري"
        subtitle="تصلك معقمة ومغلفة ومشتعلة حسب مكوناتك، وتُسترجع بعد الجلسة"
        items={[{ label: 'الرئيسية', href: '#' }, { label: 'شيشة جاهزة' }]}
      />

      <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        {/* Step 1: Zone FIRST (Unbreakable rule) */}
        <section className="surface-card p-5 space-y-3">
          <div className="flex items-center gap-2 font-extrabold text-base">
            <MapPin size={18} className="text-[#CC8400]" />
            <span>أولاً: اختر منطقة التوصيل</span>
          </div>
          <select
            value={zone?.id || ''}
            onChange={(e) => onSelectZone(zones.find((z) => z.id === +e.target.value) || null)}
            className="w-full rounded-[10px] border border-[var(--border-c)] bg-[var(--bg-card)] px-3.5 py-2.5 text-sm font-bold"
          >
            <option value="">اختر منطقتك للبدء</option>
            {zones.map((z) => (
              <option key={z.id} value={z.id}>
                {z.name} — التوصيل {formatPrice(z.ship_fee)}
                {z.min_order > 0 ? ` · الحد الأدنى ${formatPrice(z.min_order)}` : ''}
              </option>
            ))}
          </select>
          {zone && (
            <p className="text-xs text-[var(--text-muted)]">
              التوصيل: <b>{formatPrice(zone.ship_fee)}</b> · المدة المتوقعة: <b>{zone.eta}</b>
              {zone.min_order > 0 && (
                <>
                  {' '}
                  · الحد الأدنى: <b>{formatPrice(zone.min_order)}</b>
                </>
              )}
            </p>
          )}
        </section>

        {/* Step 2: Builder shown ONLY after zone is selected */}
        {zone && (
          <>
            <section className="surface-card p-6 space-y-6">
              <h2 className="text-xl font-extrabold flex items-center gap-2">
                <Flame size={20} className="text-[#CC8400]" />
                <span>كوّن شيشتك الجاهزة</span>
              </h2>

              {/* Flavors */}
              <div className="space-y-2.5">
                <div className="text-xs font-extrabold">١. اختر النكهة</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {flavors.map((p) => {
                    const active = fl === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setFl(p.id)}
                        className={`text-right rounded-[12px] p-3 border transition flex items-center justify-between gap-3 ${
                          active
                            ? 'border-[#CC8400] bg-[#CC8400]/10 ring-1 ring-[#CC8400]'
                            : 'border-[var(--border-c)] hover:border-[#CC8400]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={p.image || '/images/flavor-apple.svg'}
                            alt={p.name}
                            loading="lazy"
                            className="w-12 h-12 rounded-[10px] object-cover bg-[#0F172A] shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-extrabold text-sm truncate">{p.name}</div>
                            {p.strength && <div className="text-xs text-[var(--text-muted)]">{p.strength}</div>}
                          </div>
                        </div>
                        <span className="font-extrabold text-xs sm:text-sm text-[#CC8400] whitespace-nowrap">
                          {formatPrice(p.price)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Heads */}
              <div className="space-y-2.5">
                <div className="text-xs font-extrabold">٢. اختر نوع الرأس</div>
                <div className="flex flex-wrap gap-2.5">
                  {heads.map((p) => {
                    const active = (selHd?.id || 0) === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setHd(p.id)}
                        className={`px-4 py-2.5 rounded-[10px] text-xs sm:text-sm font-bold border transition ${
                          active
                            ? 'border-[#CC8400] bg-[#CC8400]/10 text-[#CC8400]'
                            : 'border-[var(--border-c)] hover:border-[#CC8400]'
                        }`}
                      >
                        {p.name} {p.price > 0 ? `(+${formatPrice(p.price)})` : '(مشمول)'}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Addons */}
              <div className="space-y-2.5">
                <div className="text-xs font-extrabold">٣. إضافات اختيارية</div>
                <div className="flex flex-wrap gap-2.5">
                  {addons.map((p) => {
                    const active = ad.includes(p.id);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setAd(active ? ad.filter((x) => x !== p.id) : [...ad, p.id])}
                        className={`px-4 py-2.5 rounded-[10px] text-xs sm:text-sm font-bold border transition ${
                          active
                            ? 'border-[#CC8400] bg-[#CC8400]/10 text-[#CC8400]'
                            : 'border-[var(--border-c)] hover:border-[#CC8400]'
                        }`}
                      >
                        {p.name} (+{formatPrice(p.price)})
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Rental Hours */}
              <div className="space-y-2.5">
                <div className="text-xs font-extrabold flex items-center gap-1.5">
                  <Clock size={14} className="text-[#CC8400]" /> ٤. مدة الجلسة قبل الاسترجاع
                </div>
                <div className="flex gap-2.5">
                  {[4, 6, 12].map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setHours(h)}
                      className={`px-5 py-2 rounded-[10px] text-xs font-bold border transition ${
                        hours === h
                          ? 'border-[#CC8400] bg-[#CC8400]/10 text-[#CC8400]'
                          : 'border-[var(--border-c)]'
                      }`}
                    >
                      {formatNum(h)} ساعات
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                disabled={!selFl || !selHd}
                onClick={() => {
                  onAddRig({ flavor: selFl!, head: selHd!, addons: selAds, hours });
                  setFl(0);
                  setAd([]);
                }}
                className="w-full rounded-[12px] bg-[#CC8400] hover:bg-[#B37400] disabled:bg-gray-300 dark:disabled:bg-gray-700 text-white py-3.5 text-sm font-extrabold transition"
              >
                {!selFl
                  ? 'اختر النكهة أولاً'
                  : `أضف إلى الحقيبة · ${formatPrice(draftPrice)}`}
              </button>
            </section>

            {/* Configured Rigs */}
            {rigs.length > 0 && (
              <section className="space-y-3">
                <h3 className="font-extrabold text-base">الشيش المضافة ({formatNum(rigs.length)})</h3>
                {rigs.map((r, i) => (
                  <div key={i} className="surface-card p-4 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-extrabold text-sm">
                        شيشة #{formatNum(i + 1)}: {r.flavor.name}
                      </div>
                      <div className="text-xs text-[var(--text-muted)]">
                        {r.head.name} · {formatNum(r.hours)} ساعات
                        {r.addons.length > 0 && ` · ${r.addons.map((a) => a.name).join('، ')}`}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-extrabold text-sm text-[#CC8400]">{formatPrice(rigPrice(r))}</span>
                      <button
                        type="button"
                        onClick={() => onRemoveRig(i)}
                        className="text-red-600 p-1.5 rounded-lg hover:bg-red-50"
                        aria-label="حذف"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </section>
            )}

            {/* Proceed Card with explicit disabled reason */}
            <div className="surface-card p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <div className="text-xs text-[var(--text-muted)]">الإجمالي قبل التوصيل</div>
                <div className="text-xl font-extrabold text-[#CC8400]">{formatPrice(sub)}</div>
              </div>
              <button
                type="button"
                disabled={!!blockedReason}
                onClick={onProceedToCheckout}
                className="w-full sm:w-auto rounded-[12px] bg-[#CC8400] hover:bg-[#B37400] disabled:bg-gray-300 dark:disabled:bg-gray-700 disabled:text-gray-600 text-white px-8 py-3.5 text-sm font-extrabold transition"
              >
                {blockedReason || 'متابعة إلى الدفع'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
