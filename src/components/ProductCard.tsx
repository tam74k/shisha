import { motion } from 'motion/react';
import { Heart, ShoppingBag } from 'lucide-react';
import { Product } from '../types';
import { formatPrice } from '../utils/format';
import Stars from './Stars';

export default function ProductCard({
  product,
  wished,
  onToggleWish,
  onAddToCart,
}: {
  product: Product;
  wished: boolean;
  onToggleWish: (id: number) => void;
  onAddToCart: (p: Product) => void;
}) {
  const badges: string[] = [];
  if (product.badge) badges.push(product.badge);
  if (product.old_price && product.old_price > product.price && !badges.includes('خصم')) {
    badges.push('خصم');
  }

  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2 }}
      className="surface-card overflow-hidden flex flex-col justify-between shadow-[0_1px_4px_rgba(15,23,42,0.04)] hover:shadow-[0_10px_24px_rgba(15,23,42,0.1)] transition-shadow"
    >
      <div>
        <div className="relative aspect-square overflow-hidden rounded-t-[15px] bg-[#0F172A]">
          <a href={`#product-${product.id}`} className="block w-full h-full">
            <img
              src={product.image || '/images/shisha-stainless.svg'}
              alt={product.name}
              loading="lazy"
              className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
            />
          </a>

          {/* Top-right gold badges (up to 2) */}
          {badges.length > 0 && (
            <div className="absolute top-3 right-3 flex flex-col gap-1 items-end">
              {badges.slice(0, 2).map((b, i) => (
                <span
                  key={i}
                  className="bg-[#CC8400] text-white text-[11px] font-bold px-2.5 py-0.5 rounded-[6px] shadow-xs"
                >
                  {b}
                </span>
              ))}
            </div>
          )}

          {/* Top-left circular heart button */}
          <button
            type="button"
            onClick={() => onToggleWish(product.id)}
            aria-label={wished ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
            className="absolute top-3 left-3 w-9 h-9 rounded-full bg-white text-gray-700 flex items-center justify-center shadow-sm hover:scale-105 transition"
          >
            <Heart
              size={17}
              className={wished ? 'fill-red-600 text-red-600' : 'text-gray-600'}
            />
          </button>
        </div>

        <div className="p-4 pb-2 space-y-1.5">
          <a href={`#product-${product.id}`} className="block">
            <h3 className="font-extrabold text-sm sm:text-base line-clamp-1 hover:text-[#CC8400] transition">
              {product.name}
            </h3>
          </a>
          <Stars rating={product.rating ?? 4.5} count={product.rating_count} size={13} />
          <div className="flex items-baseline gap-2 pt-1 flex-wrap">
            <span className="text-base sm:text-lg font-extrabold text-[#CC8400]">
              {formatPrice(product.price)}
            </span>
            {product.old_price && product.old_price > product.price && (
              <s className="text-xs text-[var(--text-muted)]">{formatPrice(product.old_price)}</s>
            )}
          </div>
        </div>
      </div>

      <div className="p-4 pt-2">
        <button
          type="button"
          onClick={() => onAddToCart(product)}
          className="w-full rounded-[10px] bg-[#CC8400] hover:bg-[#B37400] text-white py-2.5 px-3 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition active:scale-[0.98]"
        >
          <ShoppingBag size={15} />
          <span>أضف إلى السلة</span>
        </button>
      </div>
    </motion.div>
  );
}
