import { RotateCcw } from 'lucide-react';
import { formatPrice } from '../utils/format';
import Stars from './Stars';

export type ShopFilters = {
  categories: string[];
  maxPrice: number;
  minRating: number;
  badges: string[];
  color: string;
};

const COLOR_MAP: Record<string, string> = {
  أسود: '#111827',
  ذهبي: '#CC8400',
  فضي: '#94A3B8',
};

export default function FilterSidebar({
  allCategories,
  maxPossiblePrice,
  filters,
  onChange,
  onReset,
}: {
  allCategories: string[];
  maxPossiblePrice: number;
  filters: ShopFilters;
  onChange: (next: ShopFilters) => void;
  onReset: () => void;
}) {
  const isAll = filters.categories.length === 0;

  const toggleCategory = (cat: string) => {
    if (cat === 'جميع المنتجات') {
      onChange({ ...filters, categories: [] });
      return;
    }
    const exists = filters.categories.includes(cat);
    const next = exists ? filters.categories.filter((c) => c !== cat) : [...filters.categories, cat];
    onChange({ ...filters, categories: next });
  };

  const toggleBadge = (b: string) => {
    const exists = filters.badges.includes(b);
    onChange({
      ...filters,
      badges: exists ? filters.badges.filter((x) => x !== b) : [...filters.badges, b],
    });
  };

  return (
    <aside className="surface-card p-5 space-y-6">
      {/* Categories */}
      <div className="space-y-2.5">
        <h3 className="font-extrabold text-sm">التصنيف</h3>
        <label className="flex items-center gap-2.5 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={isAll}
            onChange={() => toggleCategory('جميع المنتجات')}
            className="w-4 h-4 accent-[#CC8400] rounded"
          />
          <span className={isAll ? 'font-bold text-[#CC8400]' : ''}>جميع المنتجات</span>
        </label>
        {allCategories.map((c) => {
          const checked = filters.categories.includes(c);
          return (
            <label key={c} className="flex items-center gap-2.5 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={checked}
                onChange={() => toggleCategory(c)}
                className="w-4 h-4 accent-[#CC8400] rounded"
              />
              <span className={checked ? 'font-bold text-[#CC8400]' : ''}>{c}</span>
            </label>
          );
        })}
      </div>

      {/* Price Slider */}
      <div className="space-y-2.5 border-t border-[var(--border-c)] pt-5">
        <div className="flex items-center justify-between text-sm">
          <h3 className="font-extrabold">السعر</h3>
          <span className="text-xs font-bold text-[#CC8400]">حتى {formatPrice(filters.maxPrice)}</span>
        </div>
        <input
          type="range"
          min={50}
          max={Math.max(500, maxPossiblePrice)}
          step={25}
          value={filters.maxPrice}
          onChange={(e) => onChange({ ...filters, maxPrice: +e.target.value })}
          className="w-full accent-[#CC8400] cursor-pointer"
        />
      </div>

      {/* 5-row Star Rating */}
      <div className="space-y-2 border-t border-[var(--border-c)] pt-5">
        <h3 className="font-extrabold text-sm">التقييم</h3>
        {[5, 4, 3, 2, 1].map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => onChange({ ...filters, minRating: filters.minRating === r ? 0 : r })}
            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-[10px] text-xs transition ${
              filters.minRating === r
                ? 'bg-[#CC8400]/10 border border-[#CC8400]'
                : 'hover:bg-[var(--bg-alt)] border border-transparent'
            }`}
          >
            <Stars rating={r} showText={false} size={13} />
            <span className="text-[var(--text-muted)] font-semibold">{r} نجوم فأعلى</span>
          </button>
        ))}
      </div>

      {/* Badges */}
      <div className="space-y-2.5 border-t border-[var(--border-c)] pt-5">
        <h3 className="font-extrabold text-sm">الشارات</h3>
        <div className="flex flex-wrap gap-2">
          {['جديد', 'خصم', 'الأكثر مبيعاً'].map((b) => {
            const active = filters.badges.includes(b);
            return (
              <button
                key={b}
                type="button"
                onClick={() => toggleBadge(b)}
                className={`px-3 py-1 rounded-[6px] text-xs font-bold border transition ${
                  active
                    ? 'bg-[#CC8400] text-white border-[#CC8400]'
                    : 'border-[var(--border-c)] hover:border-[#CC8400]'
                }`}
              >
                {b}
              </button>
            );
          })}
        </div>
      </div>

      {/* Color Circles */}
      <div className="space-y-2.5 border-t border-[var(--border-c)] pt-5">
        <h3 className="font-extrabold text-sm">اللون</h3>
        <div className="flex items-center gap-3">
          {Object.entries(COLOR_MAP).map(([name, hex]) => {
            const active = filters.color === name;
            return (
              <button
                key={name}
                type="button"
                title={name}
                onClick={() => onChange({ ...filters, color: active ? '' : name })}
                className={`w-7 h-7 rounded-full border-2 transition ${
                  active ? 'border-[#CC8400] scale-110 ring-2 ring-[#CC8400]/30' : 'border-gray-300'
                }`}
                style={{ backgroundColor: hex }}
              />
            );
          })}
        </div>
      </div>

      {/* Reset Button */}
      <button
        type="button"
        onClick={onReset}
        className="w-full rounded-[10px] bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 py-2.5 text-xs font-bold flex items-center justify-center gap-1.5 transition"
      >
        <RotateCcw size={14} />
        <span>مسح الفلاتر</span>
      </button>
    </aside>
  );
}
