import { ChevronLeft } from 'lucide-react';

export default function Breadcrumb({
  title,
  subtitle,
  items,
  darkBanner = false,
}: {
  title: string;
  subtitle?: string;
  items: { label: string; href?: string }[];
  darkBanner?: boolean;
}) {
  if (darkBanner) {
    return (
      <section className="relative overflow-hidden bg-[#0F172A] text-white py-10 sm:py-14">
        <img
          src="/images/shisha-stainless.svg"
          alt=""
          loading="lazy"
          className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A] via-[#0F172A]/75 to-[#0F172A]/85" />
        <div className="relative max-w-7xl mx-auto px-4 space-y-2">
          <nav className="flex items-center gap-1.5 text-xs text-gray-300">
            {items.map((it, idx) => (
              <span key={idx} className="inline-flex items-center gap-1.5">
                {idx > 0 && <ChevronLeft size={13} className="text-[#CC8400]" />}
                {it.href ? (
                  <a href={it.href} className="hover:text-[#CC8400] transition">
                    {it.label}
                  </a>
                ) : (
                  <span className="text-[#CC8400] font-bold">{it.label}</span>
                )}
              </span>
            ))}
          </nav>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">{title}</h1>
          {subtitle && <p className="text-sm text-gray-300 max-w-2xl">{subtitle}</p>}
        </div>
      </section>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 pt-6 pb-2 space-y-1.5">
      <nav className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
        {items.map((it, idx) => (
          <span key={idx} className="inline-flex items-center gap-1.5">
            {idx > 0 && <ChevronLeft size={13} />}
            {it.href ? (
              <a href={it.href} className="hover:text-[#CC8400] transition">
                {it.label}
              </a>
            ) : (
              <span className="text-[#CC8400] font-bold">{it.label}</span>
            )}
          </span>
        ))}
      </nav>
      <h1 className="text-2xl sm:text-3xl font-extrabold">{title}</h1>
    </div>
  );
}
