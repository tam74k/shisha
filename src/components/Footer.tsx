import { MessageCircle, Phone, MapPin } from 'lucide-react';
import { STORE_SETTINGS } from '../utils/format';
import HookahIcon from './HookahIcon';

export default function Footer() {
  return (
    <footer className="bg-[#0F172A] text-gray-300 mt-16 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="w-9 h-9 rounded-full bg-[#CC8400] text-white flex items-center justify-center">
              <HookahIcon size={20} />
            </span>
            <span className="font-logo text-3xl text-[#CC8400]">{STORE_SETTINGS.brand}</span>
          </div>
          <p className="text-xs leading-relaxed text-gray-400">
            متجر متخصص في الشيش الفاخرة وملحقاتها الأصلية، مع خدمة توصيل الشيشة الجاهزة بالشيخ زايد و٦ أكتوبر.
          </p>
        </div>

        <div className="space-y-3">
          <h4 className="font-extrabold text-white text-sm">روابط سريعة</h4>
          <ul className="space-y-2 text-xs">
            <li><a href="#" className="hover:text-[#CC8400] transition">الرئيسية</a></li>
            <li><a href="#shop" className="hover:text-[#CC8400] transition">المتجر</a></li>
            <li><a href="#delivery" className="hover:text-[#CC8400] transition">شيشة جاهزة دليفري</a></li>
            <li><a href="#track" className="hover:text-[#CC8400] transition">تتبّع طلبك</a></li>
          </ul>
        </div>

        <div className="space-y-3">
          <h4 className="font-extrabold text-white text-sm">عن المتجر</h4>
          <ul className="space-y-2 text-xs">
            <li><a href="#about" className="hover:text-[#CC8400] transition">من نحن</a></li>
            <li><a href="#contact" className="hover:text-[#CC8400] transition">تواصل معنا</a></li>
            <li><a href="#wishlist" className="hover:text-[#CC8400] transition">المفضلة</a></li>
            <li><a href="#admin" className="hover:text-[#CC8400] transition">لوحة الإدارة</a></li>
          </ul>
        </div>

        <div className="space-y-3">
          <h4 className="font-extrabold text-white text-sm">التواصل والدعم</h4>
          <div className="space-y-2 text-xs">
            <div className="flex items-center gap-2">
              <MapPin size={14} className="text-[#CC8400]" />
              <span>الشيخ زايد · ٦ أكتوبر</span>
            </div>
            <a href={`tel:${STORE_SETTINGS.phone}`} dir="ltr" className="flex items-center gap-2 hover:text-[#CC8400]">
              <Phone size={14} className="text-[#CC8400]" />
              <span>{STORE_SETTINGS.phone}</span>
            </a>
            <a
              href={`https://wa.me/${STORE_SETTINGS.whatsapp}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 mt-2 rounded-[10px] bg-[#CC8400] hover:bg-[#B37400] text-white px-4 py-2 font-bold transition"
            >
              <MessageCircle size={15} />
              <span>دعم واتساب</span>
            </a>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-800 py-4 px-4 text-center text-[11px] text-gray-500">
        جميع الحقوق محفوظة © {new Date().getFullYear()} {STORE_SETTINGS.brand} — للبالغين ١٨ عاماً فأكثر فقط
      </div>
    </footer>
  );
}
