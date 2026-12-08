import { useEffect, useState } from 'react';
import { Heart, ShoppingBag } from 'lucide-react';
import { Product, Review } from '../types';
import { api, formatNum, formatPrice } from '../utils/format';
import Breadcrumb from '../components/Breadcrumb';
import Stars from '../components/Stars';
import QtyStepper from '../components/QtyStepper';
import ProductCard from '../components/ProductCard';

export default function ProductPage({
  productId,
  products,
  wishlist,
  onToggleWish,
  onAddToCart,
}: {
  productId: number;
  products: Product[];
  wishlist: number[];
  onToggleWish: (id: number) => void;
  onAddToCart: (p: Product, qty?: number, options?: Record<string, string>) => void;
}) {
  const product = products.find((p) => p.id === productId);
  const [qty, setQty] = useState(1);
  const [selectedOpts, setSelectedOpts] = useState<Record<string, string>>({});
  const [tab, setTab] = useState<'desc' | 'specs' | 'care'>('desc');
  const [reviews, setReviews] = useState<Review[]>([]);
  const [showSticky, setShowSticky] = useState(false);

  useEffect(() => {
    setQty(1);
    if (product?.variants?.length) {
      const defaults: Record<string, string> = {};
      product.variants.forEach((v) => {
        if (v.options[0]) defaults[v.label] = v.options[0];
      });
      setSelectedOpts(defaults);
    } else {
      setSelectedOpts({});
    }
    api('/reviews?product_id=' + productId).then(setReviews).catch(() => {});
  }, [productId, product?.id]);

  useEffect(() => {
    const onScroll = () => setShowSticky(window.scrollY > 420);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center space-y-3">
        <p className="font-bold">المنتج غير موجود.</p>
        <a href="#shop" className="inline-block rounded-[10px] bg-[#CC8400] text-white px-5 py-2.5 text-sm font-bold">
          العودة للمتجر
        </a>
      </div>
    );
  }

  const wished = wishlist.includes(product.id);
  const related = products.filter((p) => p.kind === 'shop' && p.id !== product.id).slice(0, 4);
  const avgRating = product.rating ?? 4.8;
  const totalReviews = reviews.length || product.rating_count || 12;

  return (
    <div className="pb-20">
      <Breadcrumb
        title={product.name}
        items={[
          { label: 'الرئيسية', href: '#' },
          { label: 'المتجر', href: '#shop' },
          { label: product.name },
        ]}
      />

      <div className="max-w-7xl mx-auto px-4 py-6 space-y-14">
        {/* Main Product Split */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          {/* Right: Large 1:1 Image */}
          <div className="aspect-square rounded-[16px] overflow-hidden border border-[var(--border-c)] bg-[#0F172A]">
            <img
              src={product.image || '/images/shisha-stainless.svg'}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          </div>

          {/* Left: Details */}
          <div className="space-y-5">
            <div className="flex items-center gap-2 flex-wrap">
              {product.badge && (
                <span className="bg-[#CC8400] text-white text-xs font-bold px-2.5 py-1 rounded-[6px]">
                  {product.badge}
                </span>
              )}
              {product.category && (
                <span className="text-xs font-bold text-[var(--text-muted)]">{product.category}</span>
              )}
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold">{product.name}</h2>
            <Stars rating={avgRating} count={totalReviews} size={16} />

            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-extrabold text-[#CC8400]">{formatPrice(product.price)}</span>
              {product.old_price && product.old_price > product.price && (
                <s className="text-base text-[var(--text-muted)]">{formatPrice(product.old_price)}</s>
              )}
            </div>

            <p className="text-sm text-[var(--text-muted)] leading-relaxed">
              {product.description || 'منتج أصلي عالي الجودة مختار بعناية لعشاق الشيشة الراقية.'}
            </p>

            {/* Variants */}
            {product.variants && product.variants.length > 0 && (
              <div className="space-y-4 pt-2">
                {product.variants.map((vg) => (
                  <div key={vg.label} className="space-y-2">
                    <div className="text-xs font-extrabold">{vg.label}</div>
                    <div className="flex flex-wrap gap-2">
                      {vg.options.map((opt) => {
                        const active = selectedOpts[vg.label] === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setSelectedOpts({ ...selectedOpts, [vg.label]: opt })}
                            className={`px-4 py-2 rounded-[10px] text-xs font-bold border transition ${
                              active
                                ? 'border-[#CC8400] bg-[#CC8400]/10 text-[#CC8400]'
                                : 'border-[var(--border-c)] hover:border-[#CC8400]'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Qty & Add to Cart + Heart */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <QtyStepper value={qty} max={product.stock} onChange={setQty} />
              <button
                type="button"
                onClick={() => onAddToCart(product, qty, selectedOpts)}
                className="flex-1 min-w-[180px] rounded-[12px] bg-[#CC8400] hover:bg-[#B37400] text-white py-3 px-6 text-sm font-extrabold flex items-center justify-center gap-2 transition"
              >
                <ShoppingBag size={18} />
                <span>أضف إلى السلة</span>
              </button>
              <button
                type="button"
                onClick={() => onToggleWish(product.id)}
                aria-label="المفضلة"
                className="w-12 h-12 rounded-[12px] border border-[var(--border-c)] flex items-center justify-center hover:border-[#CC8400] transition"
              >
                <Heart size={20} className={wished ? 'fill-red-600 text-red-600' : ''} />
              </button>
            </div>
          </div>
        </div>

        {/* Info Tabs */}
        <section className="surface-card p-6 space-y-4">
          <div className="flex gap-2 border-b border-[var(--border-c)] pb-3">
            {[
              ['desc', 'الوصف'],
              ['specs', 'المكوّنات والمواصفات'],
              ['care', 'العناية والاستخدام'],
            ].map(([k, l]) => (
              <button
                key={k}
                onClick={() => setTab(k as any)}
                className={`px-4 py-2 rounded-[10px] text-xs sm:text-sm font-bold transition ${
                  tab === k ? 'bg-[#CC8400] text-white' : 'hover:bg-[var(--bg-alt)]'
                }`}
              >
                {l}
              </button>
            ))}
          </div>

          {tab === 'desc' && (
            <p className="text-sm text-[var(--text-muted)] leading-relaxed">
              {product.description || 'تم تصميم هذا المنتج وفق أعلى معايير الجودة لتقديم أداء ثابت ونكهة نقية.'}
            </p>
          )}
          {tab === 'specs' && (
            <div className="divide-y divide-[var(--border-c)] max-w-xl">
              {product.specs && product.specs.length > 0 ? (
                product.specs.map((s, idx) => (
                  <div key={idx} className="py-2.5 flex justify-between text-sm">
                    <span className="text-[var(--text-muted)]">{s.label}</span>
                    <span className="font-bold">{s.value}</span>
                  </div>
                ))
              ) : (
                <p className="text-sm text-[var(--text-muted)]">منتج قياسي بمواصفات أصلية معتمدة.</p>
              )}
            </div>
          )}
          {tab === 'care' && (
            <p className="text-sm text-[var(--text-muted)] leading-relaxed">
              يُغسل بالماء الدافئ ويُجفف جيداً بعد كل استخدام للحفاظ على نقاء الطعم ولمعان المعدن، ويُحفظ في مكان جاف بعيداً عن الرطوبة.
            </p>
          )}
        </section>

        {/* Complete the Look */}
        <section className="space-y-5">
          <h3 className="text-xl sm:text-2xl font-extrabold">أكمل الإطلالة</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {related.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                wished={wishlist.includes(p.id)}
                onToggleWish={onToggleWish}
                onAddToCart={(x) => onAddToCart(x, 1)}
              />
            ))}
          </div>
        </section>

        {/* Reviews & Ratings */}
        <section className="space-y-5">
          <h3 className="text-xl sm:text-2xl font-extrabold">التقييمات والآراء</h3>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="surface-card p-6 space-y-4">
              <div className="flex items-center gap-4">
                <span className="text-5xl font-extrabold text-[#CC8400]">
                  {avgRating.toFixed(1).replace('.', '٫')}
                </span>
                <div className="space-y-1">
                  <Stars rating={avgRating} showText={false} size={16} />
                  <p className="text-xs text-[var(--text-muted)]">بناءً على {formatNum(totalReviews)} تقييم</p>
                </div>
              </div>
              <div className="space-y-2">
                {[
                  [5, 82],
                  [4, 14],
                  [3, 4],
                  [2, 0],
                  [1, 0],
                ].map(([star, pct]) => (
                  <div key={star} className="flex items-center gap-2 text-xs">
                    <span className="w-8 font-bold">{formatNum(star)} ★</span>
                    <div className="flex-1 h-2 rounded-full bg-[var(--bg-alt)] overflow-hidden">
                      <div className="h-full bg-[#FBBF24] rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="w-9 text-left text-[var(--text-muted)]">{formatNum(pct)}٪</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {(reviews.length
                ? reviews
                : [
                    { id: 1, author: 'أحمد محمود', rating: 5, comment: 'خامة ممتازة وتغليف احترافي.' },
                    { id: 2, author: 'كريم عادل', rating: 5, comment: 'سحب ناعم وتوصيل سريع جداً.' },
                  ]
              ).map((r: any) => (
                <div key={r.id} className="surface-card p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-sm">{r.author}</span>
                    <Stars rating={r.rating} showText={false} size={13} />
                  </div>
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed">{r.comment}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Suggested Products */}
        <section className="space-y-5">
          <h3 className="text-xl sm:text-2xl font-extrabold">منتجات مقترحة</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {related.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                wished={wishlist.includes(p.id)}
                onToggleWish={onToggleWish}
                onAddToCart={(x) => onAddToCart(x, 1)}
              />
            ))}
          </div>
        </section>
      </div>

      {/* Sticky Bottom Add Bar */}
      {showSticky && (
        <div
          style={{ backgroundColor: 'var(--bg-header)' }}
          className="fixed bottom-0 inset-x-0 z-30 backdrop-blur border-t border-[var(--border-c)] py-2.5 px-4 shadow-lg"
        >
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={product.image || '/images/shisha-stainless.svg'}
                alt=""
                className="w-11 h-11 rounded-[10px] object-cover bg-[#0F172A] shrink-0"
              />
              <div className="min-w-0">
                <div className="font-extrabold text-xs sm:text-sm truncate">{product.name}</div>
                <div className="text-xs font-extrabold text-[#CC8400]">{formatPrice(product.price)}</div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <QtyStepper compact value={qty} max={product.stock} onChange={setQty} />
              <button
                type="button"
                onClick={() => onAddToCart(product, qty, selectedOpts)}
                className="rounded-[10px] bg-[#CC8400] hover:bg-[#B37400] text-white px-4 py-2 text-xs sm:text-sm font-extrabold"
              >
                أضف للسلة
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
