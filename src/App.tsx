import { lazy, Suspense, useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { CartEntry, Product, Rig, Zone } from './types';
import { api, ld, sv } from './utils/format';
import Header from './components/Header';
import Footer from './components/Footer';
import Home from './pages/Home';
import Shop from './pages/Shop';
import ProductPage from './pages/Product';
import Wishlist from './pages/Wishlist';
import CartPage from './pages/Cart';
import Checkout from './pages/Checkout';
import DeliveryPage from './pages/Delivery';
import Track from './pages/Track';
import About from './pages/About';
import Contact from './pages/Contact';

const Admin = lazy(() => import('./pages/Admin'));

export default function App() {
  const [hash, setHash] = useState(location.hash || '');
  const [dark, setDark] = useState(() => ld('theme_dark', false));
  const [products, setProducts] = useState<Product[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [zone, setZone] = useState<Zone | null>(null);

  const [wishlist, setWishlist] = useState<number[]>(() => ld('wishlist', []));
  const [shopCart, setShopCart] = useState<CartEntry[]>(() => ld('cart_v2', []));
  const [rigs, setRigs] = useState<Rig[]>(() => ld('rigs', []));
  const [cartMode, setCartMode] = useState<'shop' | 'delivery'>(() => ld('cart_mode', 'shop'));
  const [coupon, setCoupon] = useState<{ code: string; discount: number; label: string } | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [shopCat, setShopCat] = useState('');
  const [lastOrderCode, setLastOrderCode] = useState('');
  const [toast, setToast] = useState('');

  useEffect(() => {
    const onHash = () => {
      setHash(location.hash || '');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    sv('theme_dark', dark);
  }, [dark]);

  useEffect(() => sv('wishlist', wishlist), [wishlist]);
  useEffect(() => sv('cart_v2', shopCart), [shopCart]);
  useEffect(() => sv('rigs', rigs), [rigs]);
  useEffect(() => sv('cart_mode', cartMode), [cartMode]);
  useEffect(() => {
    if (zone) sv('zone', zone.id);
  }, [zone]);

  useEffect(() => {
    api('/catalog?kind=all').then(setProducts).catch(() => {});
    api('/zones')
      .then((z: Zone[]) => {
        setZones(z);
        setZone(z.find((x) => x.id === ld('zone', 0)) || null);
      })
      .catch(() => {});
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2400);
  };

  const toggleWish = (id: number) => {
    setWishlist((prev) => {
      const exists = prev.includes(id);
      showToast(exists ? 'تمت الإزالة من المفضلة' : 'تم الحفظ في المفضلة');
      return exists ? prev.filter((x) => x !== id) : [...prev, id];
    });
  };

  const addToShopCart = (product: Product, qty = 1, options?: Record<string, string>) => {
    setCartMode('shop');
    setShopCart((prev) => {
      const optKey = JSON.stringify(options || {});
      const idx = prev.findIndex((it) => it.product.id === product.id && JSON.stringify(it.options || {}) === optKey);
      if (idx >= 0) {
        return prev.map((it, i) =>
          i === idx ? { ...it, qty: Math.min(product.stock, it.qty + qty) } : it
        );
      }
      return [...prev, { product, qty: Math.min(product.stock, qty), options }];
    });
    showToast(`تمت إضافة "${product.name}" إلى السلة`);
  };

  const addRig = (r: Rig) => {
    setCartMode('delivery');
    setRigs((prev) => [...prev, r]);
    showToast(`تمت إضافة "${r.flavor.name}" إلى حقيبة الشيشة الجاهزة`);
  };

  const cartCount =
    cartMode === 'shop'
      ? shopCart.reduce((a, x) => a + x.qty, 0)
      : rigs.length;

  if (hash === '#admin') {
    return (
      <Suspense fallback={<div className="p-10 text-center font-bold">جاري تحميل لوحة الإدارة...</div>}>
        <Admin />
      </Suspense>
    );
  }

  let page = (
    <Home
      products={products}
      wishlist={wishlist}
      onToggleWish={toggleWish}
      onAddToCart={(p) => addToShopCart(p, 1)}
      onSelectCategory={(cat) => setShopCat(cat)}
    />
  );

  if (hash === '#shop') {
    page = (
      <Shop
        products={products}
        wishlist={wishlist}
        searchQuery={searchQuery}
        initialCategory={shopCat}
        onToggleWish={toggleWish}
        onAddToCart={(p) => addToShopCart(p, 1)}
      />
    );
  } else if (hash.startsWith('#product-')) {
    const pid = Number(hash.replace('#product-', ''));
    page = (
      <ProductPage
        productId={pid}
        products={products}
        wishlist={wishlist}
        onToggleWish={toggleWish}
        onAddToCart={addToShopCart}
      />
    );
  } else if (hash === '#wishlist') {
    page = (
      <Wishlist
        products={products}
        wishlist={wishlist}
        onToggleWish={toggleWish}
        onAddToCart={(p) => addToShopCart(p, 1)}
      />
    );
  } else if (hash === '#cart') {
    page = (
      <CartPage
        mode={cartMode}
        setMode={setCartMode}
        shopCart={shopCart}
        rigs={rigs}
        zone={zone}
        coupon={coupon}
        onApplyCoupon={setCoupon}
        onUpdateShopQty={(idx, qty) =>
          setShopCart((prev) => prev.map((it, i) => (i === idx ? { ...it, qty } : it)))
        }
        onRemoveShopItem={(idx) => setShopCart((prev) => prev.filter((_, i) => i !== idx))}
        onRemoveRig={(idx) => setRigs((prev) => prev.filter((_, i) => i !== idx))}
      />
    );
  } else if (hash === '#checkout') {
    page = (
      <Checkout
        mode={cartMode}
        shopCart={shopCart}
        rigs={rigs}
        zones={zones}
        zone={zone}
        onSelectZone={setZone}
        coupon={coupon}
        onApplyCoupon={setCoupon}
        onOrderSuccess={(code, phone) => {
          sv('lastPhone', phone);
          if (cartMode === 'shop') setShopCart([]);
          else setRigs([]);
          setCoupon(null);
          setLastOrderCode(code);
          location.hash = `#track-${code}`;
        }}
      />
    );
  } else if (hash === '#delivery') {
    page = (
      <DeliveryPage
        products={products}
        zones={zones}
        zone={zone}
        onSelectZone={setZone}
        rigs={rigs}
        onAddRig={addRig}
        onRemoveRig={(idx) => setRigs((prev) => prev.filter((_, i) => i !== idx))}
        onProceedToCheckout={() => {
          setCartMode('delivery');
          location.hash = '#checkout';
        }}
      />
    );
  } else if (hash.startsWith('#track')) {
    page = <Track key={hash} id0={hash.split('-')[1] || lastOrderCode || ''} />;
  } else if (hash === '#about') {
    page = <About />;
  } else if (hash === '#contact') {
    page = <Contact />;
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        hash={hash}
        cartCount={cartCount}
        wishCount={wishlist.length}
        dark={dark}
        onToggleDark={() => setDark((d) => !d)}
        onSearch={(q) => setSearchQuery(q)}
      />

      <main className="flex-1">{page}</main>

      <Footer />

      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 bg-[#0F172A] text-white px-4 py-2.5 rounded-[12px] shadow-xl text-xs sm:text-sm font-bold flex items-center gap-2 border border-[#CC8400]/50">
          <Check size={15} className="text-[#CC8400]" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
