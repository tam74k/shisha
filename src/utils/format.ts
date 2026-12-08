const priceFmt = new Intl.NumberFormat('ar-EG', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const intFmt = new Intl.NumberFormat('ar-EG');

export const formatPrice = (n: number) => `${priceFmt.format(Number(n) || 0)} ج.م`;
export const formatNum = (n: number) => intFmt.format(Number(n) || 0);

export const ld = <T,>(k: string, d: T): T => {
  try {
    const v = localStorage.getItem(k);
    return v ? JSON.parse(v) : d;
  } catch {
    return d;
  }
};

export const sv = (k: string, v: unknown) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {}
};

export const api = (u: string, o?: RequestInit) =>
  fetch('/api' + u, { headers: { 'Content-Type': 'application/json' }, ...o }).then(async (r) => {
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw j.error || 'حدث خطأ في الاتصال';
    return j;
  });

export const STORE_SETTINGS = {
  brand: 'مزاج',
  announcements: [
    'توصيل سريع في الشيخ زايد و٦ أكتوبر',
    'الدفع عند الاستلام',
    'دعم واتساب مباشر',
  ],
  whatsapp: '201000000001',
  phone: '+201000000001',
  email: 'support@mazag-store.local',
};
