import { useState } from 'react';
import {
  Search,
  Heart,
  ShoppingBag,
  Moon,
  Sun,
  Menu,
  X,
  ChevronDown,
  Truck,
  Banknote,
  MessageCircle,
} from 'lucide-react';
import { STORE_SETTINGS, formatNum } from '../utils/format';
import HookahIcon from './HookahIcon';

export default function Header({
  hash,
  cartCount,
  wishCount,
  dark,
  onToggleDark,
  onSearch,
}: {
  hash: string;
  cartCount: number;
  wishCount: number;
  dark: boolean;
  onToggleDark: () => void;
  onSearch: (q: string) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [colOpen, setColOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [q, setQ] = useState('');

  const isActive = (target: string) => {
    if (target === '#') return hash === '' || hash === '#';
    return hash.startsWith(target);
  };

  const linkCls = (target: string) =>
    `text-sm font-bold transition hover:text-[#CC8400] ${
      isActive(target) ? 'text-[#CC8400]' : ''
    }`;

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(q);
    location.hash = '#shop';
    setSearchOpen(false);
  };

  return (
    <>
      {/* Top Navy Announcement Bar */}
      <div className="bg-[#0F172A] text-white text-[11px] sm:text-xs py-2 px-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center sm:justify-between gap-x-6 gap-y-1">
          <span className="inline-flex items-center gap-1.5">
            <Truck size={13} className="text-[#CC8400]" />
            {STORE_SETTINGS.announcements[0]}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Banknote size={13} className="text-[#CC8400]" />
            {STORE_SETTINGS.announcements[1]}
          </span>
          <a
            href={`https://wa.me/${STORE_SETTINGS.whatsapp}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 hover:text-[#CC8400] transition"
          >
            <MessageCircle size={13} className="text-[#CC8400]" />
            {STORE_SETTINGS.announcements[2]}
          </a>
        </div>
      </div>

      {/* Sticky Main Header */}
      <header
        style={{ backgroundColor: 'var(--bg-header)' }}
        className="sticky top-0 z-40 backdrop-blur border-b border-[var(--border-c)]"
      >
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          {/* Right: Mobile Hamburger + Logo */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="lg:hidden p-2 rounded-[10px] hover:bg-[var(--bg-alt)]"
              aria-label="القائمة"
            >
              <Menu size={22} />
            </button>
            <a href="#" className="flex items-center gap-2">
              <span className="w-9 h-9 rounded-full bg-[#CC8400] text-white flex items-center justify-center shadow-xs">
                <HookahIcon size={20} />
              </span>
              <span className="font-logo text-2xl sm:text-3xl text-[#CC8400] tracking-wide leading-none">
                {STORE_SETTINGS.brand}
              </span>
            </a>
          </div>

          {/* Center: Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-7">
            <a href="#" className={linkCls('#')}>
              الرئيسية
            </a>
            <a href="#shop" className={linkCls('#shop')}>
              المتجر
            </a>
            <div
              className="relative"
              onMouseEnter={() => setColOpen(true)}
              onMouseLeave={() => setColOpen(false)}
            >
              <button
                type="button"
                onClick={() => setColOpen((v) => !v)}
                className="text-sm font-bold inline-flex items-center gap-1 hover:text-[#CC8400] transition py-2"
              >
                <span>المجموعات</span>
                <ChevronDown size={15} />
              </button>
              {colOpen && (
                <div className="absolute right-0 top-full w-52 surface-card shadow-lg p-2 space-y-1 z-50">
                  {[
                    ['شيش كاملة', '#shop'],
                    ['رؤوس وأجزاء', '#shop'],
                    ['فحم وإكسسوارات', '#shop'],
                    ['معسل ونكهات', '#shop'],
                    ['شيشة جاهزة (تأجير دليفري)', '#delivery'],
                  ].map(([label, href]) => (
                    <a
                      key={label}
                      href={href}
                      onClick={() => setColOpen(false)}
                      className="block px-3 py-2 rounded-[8px] text-xs font-bold hover:bg-[var(--bg-alt)] hover:text-[#CC8400] transition"
                    >
                      {label}
                    </a>
                  ))}
                </div>
              )}
            </div>
            <a href="#delivery" className={linkCls('#delivery')}>
              شيشة جاهزة
            </a>
            <a href="#about" className={linkCls('#about')}>
              من نحن
            </a>
            <a href="#contact" className={linkCls('#contact')}>
              تواصل
            </a>
          </nav>

          {/* Left: Icons */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              className="p-2 rounded-[10px] hover:bg-[var(--bg-alt)] transition"
              aria-label="بحث"
            >
              <Search size={19} />
            </button>

            <a
              href="#wishlist"
              className="relative p-2 rounded-[10px] hover:bg-[var(--bg-alt)] transition"
              aria-label="المفضلة"
            >
              <Heart size={19} />
              {wishCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-4.5 h-4.5 px-1 rounded-full bg-[#CC8400] text-white text-[10px] font-extrabold flex items-center justify-center">
                  {formatNum(wishCount)}
                </span>
              )}
            </a>

            <a
              href="#cart"
              className="relative p-2 rounded-[10px] hover:bg-[var(--bg-alt)] transition"
              aria-label="السلة"
            >
              <ShoppingBag size={19} />
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-4.5 h-4.5 px-1 rounded-full bg-[#CC8400] text-white text-[10px] font-extrabold flex items-center justify-center">
                  {formatNum(cartCount)}
                </span>
              )}
            </a>

            <button
              type="button"
              onClick={onToggleDark}
              className="p-2 rounded-[10px] hover:bg-[var(--bg-alt)] transition"
              aria-label="تبديل الوضع الداكن"
            >
              {dark ? <Sun size={19} className="text-[#FBBF24]" /> : <Moon size={19} />}
            </button>
          </div>
        </div>

        {/* Inline Search Bar */}
        {searchOpen && (
          <form onSubmit={submitSearch} className="border-t border-[var(--border-c)] px-4 py-2.5 max-w-7xl mx-auto flex gap-2">
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="ابحث عن شيشة، فحم، خرطوم، معسل..."
              className="flex-1 rounded-[10px] border border-[var(--border-c)] bg-[var(--bg-card)] px-3 py-2 text-sm focus:outline-none focus:border-[#CC8400]"
            />
            <button
              type="submit"
              className="rounded-[10px] bg-[#CC8400] text-white px-4 py-2 text-sm font-bold"
            >
              بحث
            </button>
          </form>
        )}
      </header>

      {/* Mobile Side Drawer */}
      {menuOpen && (
        <div
          onClick={() => setMenuOpen(false)}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs lg:hidden flex"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-72 max-w-[85vw] h-full bg-[var(--bg-card)] p-5 flex flex-col justify-between shadow-2xl"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--border-c)] pb-3">
                <span className="font-logo text-2xl text-[#CC8400]">{STORE_SETTINGS.brand}</span>
                <button onClick={() => setMenuOpen(false)} className="p-1.5 rounded-lg hover:bg-[var(--bg-alt)]">
                  <X size={20} />
                </button>
              </div>
              <nav className="space-y-1">
                {[
                  ['الرئيسية', '#'],
                  ['المتجر', '#shop'],
                  ['شيشة جاهزة (توصيل)', '#delivery'],
                  ['المفضلة', '#wishlist'],
                  ['السلة', '#cart'],
                  ['تتبّع طلبك', '#track'],
                  ['من نحن', '#about'],
                  ['تواصل معنا', '#contact'],
                ].map(([label, href]) => (
                  <a
                    key={label}
                    href={href}
                    onClick={() => setMenuOpen(false)}
                    className={`block px-3 py-2.5 rounded-[10px] text-sm font-bold ${
                      isActive(href) ? 'bg-[#CC8400]/10 text-[#CC8400]' : 'hover:bg-[var(--bg-alt)]'
                    }`}
                  >
                    {label}
                  </a>
                ))}
              </nav>
            </div>
            <a
              href="#admin"
              onClick={() => setMenuOpen(false)}
              className="text-xs text-[var(--text-muted)] hover:text-[#CC8400] font-bold pt-4 border-t border-[var(--border-c)]"
            >
              لوحة الإدارة
            </a>
          </div>
        </div>
      )}
    </>
  );
}
