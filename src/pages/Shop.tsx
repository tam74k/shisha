import { useMemo, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { Product } from '../types';
import { formatNum } from '../utils/format';
import Breadcrumb from '../components/Breadcrumb';
import FilterSidebar, { ShopFilters } from '../components/FilterSidebar';
import ProductCard from '../components/ProductCard';

const PAGE_SIZE = 6;

export default function Shop({
  products,
  wishlist,
  searchQuery,
  initialCategory,
  onToggleWish,
  onAddToCart,
}: {
  products: Product[];
  wishlist: number[];
  searchQuery: string;
  initialCategory: string;
  onToggleWish: (id: number) => void;
  onAddToCart: (p: Product) => void;
}) {
  const shopProducts = useMemo(() => products.filter((p) => p.kind === 'shop'), [products]);
  const allCategories = useMemo(
    () => Array.from(new Set(shopProducts.map((p) => p.category).filter(Boolean) as string[])),
    [shopProducts]
  );
  const maxPossible = useMemo(
    () => Math.max(500, ...shopProducts.map((p) => p.price)),
    [shopProducts]
  );

  const [filters, setFilters] = useState<ShopFilters>({
    categories: initialCategory ? [initialCategory] : [],
    maxPrice: maxPossible,
    minRating: 0,
    badges: [],
    color: '',
  });
  const [sort, setSort] = useState<'newest' | 'price_asc' | 'price_desc' | 'rating'>('newest');
  const [page, setPage] = useState(1);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const resetFilters = () => {
    setFilters({
      categories: [],
      maxPrice: maxPossible,
      minRating: 0,
      badges: [],
      color: '',
    });
    setPage(1);
  };

  const filtered = useMemo(() => {
    const list = shopProducts.filter((p) => {
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        if (
          !p.name.toLowerCase().includes(q) &&
          !(p.category || '').toLowerCase().includes(q) &&
          !(p.description || '').toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      if (filters.categories.length > 0 && !filters.categories.includes(p.category || '')) return false;
      if (p.price > filters.maxPrice) return false;
      if (filters.minRating > 0 && (p.rating ?? 4.5) < filters.minRating) return false;
      if (filters.badges.length > 0) {
        const pBadges = [p.badge, p.old_price && p.old_price > p.price ? 'خصم' : ''].filter(Boolean);
        if (!filters.badges.some((b) => pBadges.includes(b))) return false;
      }
      if (filters.color && p.color !== filters.color) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sort === 'price_asc') return a.price - b.price;
      if (sort === 'price_desc') return b.price - a.price;
      if (sort === 'rating') return (b.rating ?? 0) - (a.rating ?? 0);
      return b.id - a.id;
    });
  }, [shopProducts, searchQuery, filters, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div>
      <Breadcrumb
        darkBanner
        title="المتجر"
        subtitle="تشكيلة متكاملة من الشيش الفاخرة، الرؤوس، الخراطيم، الفحم الطبيعي والمعسل"
        items={[{ label: 'الرئيسية', href: '#' }, { label: 'المتجر' }]}
      />

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="lg:hidden mb-4">
          <button
            type="button"
            onClick={() => setMobileFilterOpen((v) => !v)}
            className="w-full surface-card py-2.5 px-4 text-sm font-bold flex items-center justify-center gap-2"
          >
            <SlidersHorizontal size={16} className="text-[#CC8400]" />
            <span>{mobileFilterOpen ? 'إخفاء الفلاتر' : 'تصفية المنتجات'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
          {/* Right Filter Sidebar */}
          <div className={`${mobileFilterOpen ? 'block' : 'hidden'} lg:block lg:col-span-1`}>
            <FilterSidebar
              allCategories={allCategories}
              maxPossiblePrice={maxPossible}
              filters={filters}
              onChange={(f) => {
                setFilters(f);
                setPage(1);
              }}
              onReset={resetFilters}
            />
          </div>

          {/* Left Product Grid */}
          <div className="lg:col-span-3 space-y-5">
            <div className="surface-card p-3.5 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs sm:text-sm font-bold text-[var(--text-muted)]">
                عرض {formatNum(filtered.length)} منتج
              </span>
              <select
                aria-label="ترتيب المنتجات"
                value={sort}
                onChange={(e) => setSort(e.target.value as any)}
                className="rounded-[10px] border border-[var(--border-c)] bg-[var(--bg-card)] px-3 py-1.5 text-xs sm:text-sm font-bold"
              >
                <option value="newest">الأحدث</option>
                <option value="price_asc">السعر: من الأقل للأعلى</option>
                <option value="price_desc">السعر: من الأعلى للأقل</option>
                <option value="rating">الأعلى تقييماً</option>
              </select>
            </div>

            {paged.length === 0 ? (
              <div className="surface-card p-10 text-center space-y-3">
                <p className="font-bold text-sm text-[var(--text-muted)]">لا توجد منتجات مطابقة للفلاتر المحددة.</p>
                <button
                  onClick={resetFilters}
                  className="rounded-[10px] bg-[#CC8400] text-white px-4 py-2 text-xs font-bold"
                >
                  مسح الفلاتر
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {paged.map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    wished={wishlist.includes(p.id)}
                    onToggleWish={onToggleWish}
                    onAddToCart={onAddToCart}
                  />
                ))}
              </div>
            )}

            {/* Square Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 pt-4">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                  <button
                    key={n}
                    onClick={() => {
                      setPage(n);
                      window.scrollTo({ top: 220, behavior: 'smooth' });
                    }}
                    className={`w-10 h-10 rounded-[10px] text-sm font-extrabold border transition ${
                      safePage === n
                        ? 'bg-[#CC8400] text-white border-[#CC8400]'
                        : 'surface-card hover:border-[#CC8400]'
                    }`}
                  >
                    {formatNum(n)}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
