import { Heart } from 'lucide-react';
import { Product } from '../types';
import Breadcrumb from '../components/Breadcrumb';
import ProductCard from '../components/ProductCard';

export default function Wishlist({
  products,
  wishlist,
  onToggleWish,
  onAddToCart,
}: {
  products: Product[];
  wishlist: number[];
  onToggleWish: (id: number) => void;
  onAddToCart: (p: Product) => void;
}) {
  const saved = products.filter((p) => wishlist.includes(p.id));

  return (
    <div>
      <Breadcrumb
        darkBanner
        title="المفضلة"
        subtitle="المنتجات المحفوظة للعودة إليها لاحقاً"
        items={[{ label: 'الرئيسية', href: '#' }, { label: 'المفضلة' }]}
      />

      <div className="max-w-7xl mx-auto px-4 py-10">
        {saved.length === 0 ? (
          <div className="surface-card p-12 text-center space-y-3">
            <Heart size={40} className="mx-auto text-gray-300" />
            <p className="font-extrabold">قائمة المفضلة فارغة</p>
            <a
              href="#shop"
              className="inline-block rounded-[10px] bg-[#CC8400] text-white px-6 py-2.5 text-sm font-bold"
            >
              تصفّح المتجر
            </a>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {saved.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                wished={true}
                onToggleWish={onToggleWish}
                onAddToCart={onAddToCart}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
