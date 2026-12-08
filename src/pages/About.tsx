import { ShieldCheck, Sparkles, Truck } from 'lucide-react';
import Breadcrumb from '../components/Breadcrumb';

export default function About() {
  return (
    <div>
      <Breadcrumb
        darkBanner
        title="من نحن"
        subtitle="علامة متخصصة في الشيش الفاخرة وملحقاتها وتوصيل الشيشة الجاهزة"
        items={[{ label: 'الرئيسية', href: '#' }, { label: 'من نحن' }]}
      />

      <div className="max-w-7xl mx-auto px-4 py-12 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          <div className="aspect-square max-h-[420px] w-full rounded-[16px] overflow-hidden border border-[var(--border-c)] bg-[#0F172A]">
            <img src="/images/shisha-stainless.svg" alt="عن مزاج" className="w-full h-full object-cover" />
          </div>
          <div className="surface-card p-7 space-y-4">
            <h2 className="text-2xl font-extrabold">رؤيتنا ومعايير الجودة</h2>
            <p className="text-sm text-[var(--text-muted)] leading-relaxed">
              تأسست علامة مزاج لتقديم تجربة متكاملة تجمع بين أصالة الصناعة وجودة الخامات الحديثة من الستانلس ستيل المقاوم للصدأ والكريستال النقي.
            </p>
            <p className="text-sm text-[var(--text-muted)] leading-relaxed">
              نحرص في خدمة الشيشة الجاهزة دليفري على أعلى مستويات التعقيم والتغليف الفردي، مع متابعة دقيقة لكل طلب من لحظة التحضير وحتى الاسترجاع.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { icon: ShieldCheck, title: 'خامات معتمدة', desc: 'نختار منتجاتنا من أفضل المصادر لضمان المتانة ونقاء النكهة.' },
            { icon: Sparkles, title: 'تعقيم كامل', desc: 'كل شيشة دليفري تخضع لتعقيم شامل وتُغلف بخراطيم صحية جديدة.' },
            { icon: Truck, title: 'التزام بالمواعيد', desc: 'تغطية سريعة ومنظمة في الشيخ زايد و٦ أكتوبر.' },
          ].map((c) => {
            const Icon = c.icon;
            return (
              <div key={c.title} className="surface-card p-6 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl mx-auto bg-[#CC8400]/10 text-[#CC8400] flex items-center justify-center">
                  <Icon size={24} />
                </div>
                <h3 className="font-extrabold text-base">{c.title}</h3>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">{c.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
