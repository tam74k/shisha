import { useEffect, useState } from 'react';
import { Check, ShieldCheck, Truck, Sparkles, Award, ChevronLeft, ChevronRight } from 'lucide-react';
import { Product } from '../types';
import ProductCard from '../components/ProductCard';
import Stars from '../components/Stars';
import HookahIcon from '../components/HookahIcon';

const HERO_SLIDES = [
  {
    img: '/images/hero-shop.jpg',
    title: 'فخامة الشيشة الأصيلة',
    highlight: 'شيش كاملة، أجزاء أصلية وفحم طبيعي',
    sub: 'تشكيلة مختارة من أفخم الشيش الستانلس والكريستال والرؤوس والخراطيم بجودة تدوم.',
  },
  {
    img: '/images/hero-delivery.jpg',
    title: 'شيشتك الجاهزة أينما كنت',
    highlight: 'توصيل شيشة دليفري في أي مكان',
    sub: 'تصلك الشيشة معقمة ومغلفة ومشتعلة بنكهتك المفضلة خلال ساعة، وتُسترجع بعد الجلسة.',
  },
];

export default function Home({
  products,
  wishlist,
  onToggleWish,
  onAddToCart,
  onSelectCategory,
}: {
  products: Product[];
  wishlist: number[];
  onToggleWish: (id: number) => void;
  onAddToCart: (p: Product) => void;
  onSelectCategory: (cat: string) => void;
}) {
  const [slide, setSlide] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setSlide((s) => (s + 1) % HERO_SLIDES.length), 5500);
    return () => clearInterval(t);
  }, []);

  const current = HERO_SLIDES[slide];
  const bestSellers = products.filter((p) => p.kind === 'shop').slice(0, 4);

  const collections = [
    { title: 'شيش كاملة', desc: 'تصاميم ستانلس ستيل وكريستال فاخرة', img: '/images/shisha-stainless.svg', href: '#shop', cat: 'شيش كاملة' },
    { title: 'رؤوس وأجزاء', desc: 'خراطيم سيليكون ورؤوس فانل احترافية', img: '/images/head-clay.svg', href: '#shop', cat: 'رؤوس وأجزاء' },
    { title: 'فحم وإكسسوارات', desc: 'فحم جوز هند طبيعي ١٠٠٪ بدون رائحة', img: '/images/charcoal.svg', href: '#shop', cat: 'فحم وإكسسوارات' },
    { title: 'شيشة جاهزة دليفري', desc: 'تصلك معقمة ومشتعلة خلال ساعة', img: '/images/flavor-apple.svg', href: '#delivery', cat: '' },
  ];

  const features = [
    { icon: ShieldCheck, color: 'text-[#CC8400] bg-[#CC8400]/10', title: 'جودة أصلية ١٠٠٪', desc: 'خامات ستانلس ستيل وكريستال منتقاة بعناية.' },
    { icon: Truck, color: 'text-emerald-600 bg-emerald-500/10', title: 'توصيل سريع', desc: 'خدمة توصيل موثوقة في الشيخ زايد و٦ أكتوبر.' },
    { icon: Sparkles, color: 'text-sky-600 bg-sky-500/10', title: 'تعقيم وتغليف', desc: 'تعقيم كامل لكل شيشة جاهزة قبل خروجها.' },
    { icon: Award, color: 'text-amber-500 bg-amber-500/10', title: 'دفع عند الاستلام', desc: 'افحص طلبك واستلم بسهولة واطمئنان.' },
  ];

  const testimonials = [
    { name: 'أحمد محمود', rating: 5, text: 'الشيشة الستانلس وصلت بتغليف ممتاز وخامة تقيلة جداً، أفضل تجربة شراء.' },
    { name: 'كريم عادل', rating: 5, text: 'طلبت شيشة جاهزة دليفري في الشيخ زايد ووصلت في المعاد بالظبط ومظبوطة.' },
    { name: 'عمر طارق', rating: 5, text: 'فحم جوز الهند نضيف جداً ومالوش أي ريحة، والتعامل راقي وسريع.' },
  ];

  return (
    <div>
      {/* 1. Responsive Hero Slider (100% uncropped natural ratio on mobile, expands on md+) */}
      <section className="relative bg-[#0F172A] text-white overflow-hidden">
        <div className="relative w-full md:h-[72vh] lg:h-[82vh] md:min-h-[500px] overflow-hidden">
          {HERO_SLIDES.map((s, idx) => (
            <img
              key={s.img}
              src={s.img}
              alt={s.title}
              className={`w-full h-auto md:absolute md:inset-0 md:h-full md:object-cover object-center transition-opacity duration-700 ${
                idx === slide ? 'block opacity-95' : 'hidden md:block opacity-0 pointer-events-none'
              }`}
            />
          ))}
          <div className="hidden md:block absolute inset-0 bg-gradient-to-t from-[#0F172A]/70 via-transparent to-[#0F172A]/30" />

          {/* Prev / Next Arrows */}
          <button
            type="button"
            onClick={() => setSlide((s) => (s - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
            aria-label="الشريحة السابقة"
            className="flex absolute right-2 md:right-4 top-1/2 -translate-y-1/2 z-10 w-8 h-8 md:w-10 md:h-10 rounded-full bg-black/45 hover:bg-[#CC8400] text-white items-center justify-center backdrop-blur transition"
          >
            <ChevronRight size={18} />
          </button>
          <button
            type="button"
            onClick={() => setSlide((s) => (s + 1) % HERO_SLIDES.length)}
            aria-label="الشريحة التالية"
            className="flex absolute left-2 md:left-4 top-1/2 -translate-y-1/2 z-10 w-8 h-8 md:w-10 md:h-10 rounded-full bg-black/45 hover:bg-[#CC8400] text-white items-center justify-center backdrop-blur transition"
          >
            <ChevronLeft size={18} />
          </button>

          {/* Mobile Dots inside image bottom */}
          <div className="flex md:hidden items-center justify-center gap-2 absolute bottom-2.5 inset-x-0 z-10">
            {HERO_SLIDES.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setSlide(idx)}
                aria-label={`شريحة ${idx + 1}`}
                className={`h-2 rounded-full transition-all ${
                  idx === slide ? 'w-6 bg-[#CC8400]' : 'w-2 bg-white/50'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Hero Text & CTAs: below image on mobile (< md), overlaid on md+ */}
        <div className="md:absolute md:inset-0 md:flex md:items-center md:justify-center z-10 pointer-events-none">
          <div className="pointer-events-auto max-w-4xl mx-auto px-4 text-center space-y-4 md:space-y-6 py-7 md:py-16 drop-shadow-[0_2px_12px_rgba(0,0,0,0.75)]">
            <h1 className="text-2xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold leading-tight tracking-tight">
              {current.title}
              <span className="block text-[#CC8400] mt-1.5 md:mt-2 text-lg sm:text-2xl md:text-3xl lg:text-4xl">
                {current.highlight}
              </span>
            </h1>
            <p className="text-xs sm:text-sm md:text-base lg:text-lg text-gray-300 max-w-2xl mx-auto">{current.sub}</p>

            <div className="flex flex-wrap items-center justify-center gap-2.5 md:gap-3 pt-1">
              <a
                href="#shop"
                className="rounded-[12px] bg-[#CC8400] hover:bg-[#B37400] text-white px-5 md:px-7 py-3 md:py-3.5 text-xs md:text-base font-extrabold transition shadow-lg"
              >
                تسوّق الآن
              </a>
              <a
                href="#delivery"
                className="rounded-[12px] bg-white/15 hover:bg-[#CC8400] backdrop-blur border border-[#CC8400] text-white px-5 md:px-7 py-3 md:py-3.5 text-xs md:text-base font-extrabold inline-flex items-center gap-2 transition shadow-lg"
              >
                <HookahIcon size={18} />
                <span>اطلب إيجار شيشة الآن</span>
              </a>
              <a
                href="#collections"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById('collections')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="rounded-[12px] bg-white/10 hover:bg-white/20 backdrop-blur border border-white/25 text-white px-5 md:px-6 py-3 md:py-3.5 text-xs md:text-base font-bold transition"
              >
                استكشف المجموعات
              </a>
            </div>

            {/* Desktop Slider Dots */}
            <div className="hidden md:flex items-center justify-center gap-2 pt-2">
              {HERO_SLIDES.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSlide(idx)}
                  aria-label={`شريحة ${idx + 1}`}
                  className={`h-2.5 rounded-full transition-all ${
                    idx === slide ? 'w-8 bg-[#CC8400]' : 'w-2.5 bg-white/40 hover:bg-white/65'
                  }`}
                />
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4 md:gap-6 pt-2 text-xs md:text-sm text-gray-200">
              {['أصلي ١٠٠٪', 'توصيل سريع', 'ضمان الجودة'].map((t) => (
                <span key={t} className="inline-flex items-center gap-1.5 font-bold">
                  <span className="w-5 h-5 rounded-full bg-[#CC8400]/20 text-[#CC8400] flex items-center justify-center">
                    <Check size={13} />
                  </span>
                  {t}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Featured Collections */}
      <section id="collections" className="max-w-7xl mx-auto px-4 py-14 space-y-6">
        <div className="text-center space-y-1">
          <h2 className="text-2xl sm:text-3xl font-extrabold">المجموعات المميزة</h2>
          <p className="text-sm text-[var(--text-muted)]">اختر ما يناسب ذوقك من أقسامنا المختارة</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {collections.map((c) => (
            <a
              key={c.title}
              href={c.href}
              onClick={() => c.cat && onSelectCategory(c.cat)}
              className="group relative aspect-[3/4] rounded-[16px] overflow-hidden bg-[#0F172A] border border-[var(--border-c)]"
            >
              <img
                src={c.img}
                alt={c.title}
                loading="lazy"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
              <div className="absolute bottom-0 inset-x-0 p-5 text-white space-y-1">
                <h3 className="text-lg font-extrabold">{c.title}</h3>
                <p className="text-xs text-gray-300">{c.desc}</p>
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* 3. Best Sellers */}
      <section className="max-w-7xl mx-auto px-4 pb-14 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold">الأكثر مبيعًا</h2>
            <p className="text-sm text-[var(--text-muted)]">اختيارات عملائنا المفضلة هذا الأسبوع</p>
          </div>
          <a href="#shop" className="text-sm font-bold text-[#CC8400] hover:underline">
            عرض الكل
          </a>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {bestSellers.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              wished={wishlist.includes(p.id)}
              onToggleWish={onToggleWish}
              onAddToCart={onAddToCart}
            />
          ))}
        </div>
      </section>

      {/* 4. Brand Story */}
      <section className="surface-alt py-14 border-y border-[var(--border-c)]">
        <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          <div className="aspect-square max-h-[420px] w-full rounded-[16px] overflow-hidden border border-[var(--border-c)] bg-[#0F172A]">
            <img
              src="/images/shisha-crystal.svg"
              alt="قصة علامة مزاج"
              loading="lazy"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="space-y-4">
            <span className="text-xs font-extrabold text-[#CC8400]">قصة العلامة</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold">شغف التفاصيل وجودة الصنعة</h2>
            <p className="text-sm text-[var(--text-muted)] leading-relaxed">
              انطلقت علامة مزاج لتقديم تجربة متكاملة تجمع بين أصالة التصميم والخامات الأصلية المقاومة للصدأ مع عناية فائقة بالتغليف والتوصيل.
            </p>
            <p className="text-sm text-[var(--text-muted)] leading-relaxed">
              سواء كنت تبحث عن شيشة تدوم لسنوات أو ترغب في جلسة جاهزة تصلك معقمة ومشتعلة حتى باب بيتك، نضمن لك تجربة ثابتة في كل مرة.
            </p>
            <a
              href="#about"
              className="inline-block rounded-[10px] bg-[#CC8400] hover:bg-[#B37400] text-white px-6 py-3 text-sm font-bold transition"
            >
              اكتشف المزيد
            </a>
          </div>
        </div>
      </section>

      {/* 5. Why Us */}
      <section className="max-w-7xl mx-auto px-4 py-14 space-y-6">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-center">لماذا نحن؟</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="surface-card p-6 text-center space-y-3">
                <div className={`w-12 h-12 rounded-2xl mx-auto flex items-center justify-center ${f.color}`}>
                  <Icon size={24} />
                </div>
                <h3 className="font-extrabold text-base">{f.title}</h3>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 6. Testimonials */}
      <section className="surface-alt py-14 border-t border-[var(--border-c)]">
        <div className="max-w-7xl mx-auto px-4 space-y-6">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-center">آراء العملاء</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {testimonials.map((t) => (
              <div key={t.name} className="surface-card p-6 space-y-3">
                <Stars rating={t.rating} showText={false} />
                <p className="text-sm text-[var(--text-muted)] leading-relaxed">«{t.text}»</p>
                <div className="font-extrabold text-sm">{t.name}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
