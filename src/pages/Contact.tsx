import { MapPin, MessageCircle, Phone, Clock } from 'lucide-react';
import { STORE_SETTINGS } from '../utils/format';
import Breadcrumb from '../components/Breadcrumb';

export default function Contact() {
  return (
    <div>
      <Breadcrumb
        darkBanner
        title="تواصل معنا"
        subtitle="فريق خدمة العملاء جاهز للرد على استفساراتك وطلباتك"
        items={[{ label: 'الرئيسية', href: '#' }, { label: 'تواصل معنا' }]}
      />

      <div className="max-w-5xl mx-auto px-4 py-12 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="surface-card p-6 space-y-3 text-center">
          <div className="w-12 h-12 rounded-2xl mx-auto bg-[#CC8400]/10 text-[#CC8400] flex items-center justify-center">
            <Phone size={22} />
          </div>
          <h3 className="font-extrabold">الهاتف</h3>
          <a href={`tel:${STORE_SETTINGS.phone}`} dir="ltr" className="text-sm font-bold text-[#CC8400] block">
            {STORE_SETTINGS.phone}
          </a>
        </div>

        <div className="surface-card p-6 space-y-3 text-center">
          <div className="w-12 h-12 rounded-2xl mx-auto bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
            <MessageCircle size={22} />
          </div>
          <h3 className="font-extrabold">واتساب المباشر</h3>
          <a
            href={`https://wa.me/${STORE_SETTINGS.whatsapp}`}
            target="_blank"
            rel="noreferrer"
            className="inline-block rounded-[10px] bg-[#CC8400] text-white px-5 py-2 text-xs font-bold"
          >
            راسلنا الآن
          </a>
        </div>

        <div className="surface-card p-6 space-y-3 text-center">
          <div className="w-12 h-12 rounded-2xl mx-auto bg-sky-500/10 text-sky-600 flex items-center justify-center">
            <MapPin size={22} />
          </div>
          <h3 className="font-extrabold">نطاق الخدمة</h3>
          <p className="text-xs text-[var(--text-muted)]">الشيخ زايد · ٦ أكتوبر</p>
          <p className="text-xs text-[var(--text-muted)] flex items-center justify-center gap-1">
            <Clock size={13} /> يومياً ٢ ظهراً – ٢ صباحاً
          </p>
        </div>
      </div>
    </div>
  );
}
