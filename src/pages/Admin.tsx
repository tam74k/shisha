import { useCallback, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import {
  LogOut,
  Plus,
  Trash2,
  Save,
  RefreshCw,
  Phone,
  MapPin,
  RotateCcw,
  CheckCircle2,
  Wrench,
  Clock,
  Inbox,
  ChefHat,
  Truck,
  PackageCheck,
  CalendarClock,
} from 'lucide-react';
import { ORDER_STATUS_LABEL, ShishaUnit, UNIT_STATUS_LABEL } from '../types';
import { formatNum, formatPrice } from '../utils/format';
import HookahIcon from '../components/HookahIcon';

function parseDbDate(s?: string | null): number {
  if (!s) return 0;
  const iso = s.includes('T') ? s : s.replace(' ', 'T') + 'Z';
  const t = new Date(iso).getTime();
  return Number.isNaN(t) ? 0 : t;
}

function fmtDateTime(ms: number) {
  if (!ms) return '—';
  return new Date(ms).toLocaleString('ar-EG', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function fmtDuration(ms: number) {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function startOfTodayIso() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

const NEXT_SHOP: Record<string, string[]> = {
  received: ['preparing', 'cancelled'],
  preparing: ['on_the_way', 'cancelled'],
  on_the_way: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
};

const NEXT_DELIVERY: Record<string, string[]> = {
  received: ['preparing', 'cancelled'],
  preparing: ['on_the_way', 'cancelled'],
  on_the_way: ['delivered', 'cancelled'],
  delivered: ['returned'],
  returned: [],
  cancelled: [],
};

const ACTION_LABEL: Record<string, string> = {
  preparing: 'بدء التجهيز',
  on_the_way: 'تسليم للدليفري (في الطريق)',
  delivered: 'تم التسليم للعميل',
  returned: 'تم الاسترجاع للمحل',
  cancelled: 'إلغاء الطلب',
};

const TABS: Record<string, { label: string; cols: [string, string][] }> = {
  products: {
    label: 'المنتجات',
    cols: [
      ['kind', 'النوع (shop/delivery/head/addon)'],
      ['category', 'التصنيف'],
      ['name', 'الاسم'],
      ['price', 'السعر'],
      ['old_price', 'السعر القديم'],
      ['stock', 'المخزون'],
      ['strength', 'القوة'],
      ['badge', 'شارة'],
      ['image', 'مسار الصورة'],
    ],
  },
  zones: {
    label: 'المناطق',
    cols: [
      ['name', 'الاسم'],
      ['ship_fee', 'الشحن'],
      ['min_order', 'الحد الأدنى'],
      ['eta', 'المدة'],
      ['active', 'فعّالة (1/0)'],
    ],
  },
  branches: {
    label: 'الفروع',
    cols: [
      ['zone_id', 'رقم المنطقة'],
      ['name', 'الاسم'],
      ['phone', 'الهاتف'],
    ],
  },
  slots: {
    label: 'الفترات',
    cols: [
      ['branch_id', 'رقم الفرع'],
      ['start', 'البداية HH:MM'],
      ['capacity', 'السعة'],
    ],
  },
};

export default function Admin() {
  const [key, setKey] = useState(sessionStorage.getItem('ak') || '');
  const [authKey, setAuthKey] = useState(sessionStorage.getItem('ak') || '');
  const [ok, setOk] = useState(false);
  const [tab, setTab] = useState('orders');
  const [orders, setOrders] = useState<any[]>([]);
  const [units, setUnits] = useState<ShishaUnit[]>([]);
  const [rows, setRows] = useState<any[]>([]);
  const [msg, setMsg] = useState('');

  // Shift management (persisted in localStorage)
  const [shiftStart, setShiftStart] = useState<string>(() => {
    try {
      return localStorage.getItem('admin_shift_start') || startOfTodayIso();
    } catch {
      return startOfTodayIso();
    }
  });

  const [unitF, setUnitF] = useState<'' | 'ready' | 'with_customer' | 'in_shop'>('');
  const [newUnit, setNewUnit] = useState({ code: '', name: '', branch_id: 1, status: 'ready' });
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    try {
      localStorage.setItem('admin_shift_start', shiftStart);
    } catch {}
  }, [shiftStart]);

  useEffect(() => {
    if (!ok) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [ok]);

  const call = useCallback(
    async (u: string, m = 'GET', b?: any, overrideKey?: string) => {
      const k = overrideKey ?? authKey;
      if (/[^\x00-\xFF]/.test(k)) {
        throw 'مفتاح الإدارة يجب أن يكون بأحرف إنجليزية أو أرقام فقط (تحقق من لغة لوحة المفاتيح)';
      }
      const r = await fetch('/api/' + u, {
        method: m,
        headers: { 'Content-Type': 'application/json', 'x-admin-key': k },
        body: b ? JSON.stringify(b) : undefined,
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw j.error || 'خطأ في الاتصال';
      return j;
    },
    [authKey]
  );

  const loadAll = useCallback(
    async (overrideKey?: string) => {
      try {
        const [ords, uts] = await Promise.all([
          call('admin/orders', 'GET', undefined, overrideKey),
          call('admin/units', 'GET', undefined, overrideKey),
        ]);
        setOrders(ords);
        setUnits(uts);
        if (TABS[tab]) {
          setRows(await call('admin/' + tab, 'GET', undefined, overrideKey));
        }
        setOk(true);
        setMsg('');
      } catch (e) {
        setMsg(String(e));
        setOk(false);
      }
    },
    [call, tab]
  );

  useEffect(() => {
    if (authKey) loadAll();
  }, [authKey, loadAll]);

  useEffect(() => {
    if (!ok) return;
    const s = io();
    const reload = () => loadAll();
    s.on('order:new', reload);
    s.on('order:status', reload);
    s.on('units:update', reload);
    return () => {
      s.close();
    };
  }, [ok, loadAll]);

  if (!ok) {
    return (
      <div className="min-h-screen surface-alt flex items-center justify-center p-4">
        <div className="surface-card p-6 w-full max-w-sm shadow-sm space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-full bg-[#CC8400] text-white flex items-center justify-center">
              <HookahIcon size={21} />
            </div>
            <div>
              <h1 className="text-lg font-extrabold">لوحة تحكم مزاج</h1>
              <p className="text-xs text-[var(--text-muted)]">إدارة الوردية والطلبات وأسطول الشيش</p>
            </div>
          </div>
          <input
            type="password"
            dir="ltr"
            className="w-full border border-[var(--border-c)] bg-[var(--bg-card)] rounded-[10px] p-3 text-sm"
            placeholder="مفتاح الإدارة (Admin Key)"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                sessionStorage.setItem('ak', key);
                setAuthKey(key);
                loadAll(key);
              }
            }}
          />
          {msg && <p className="text-xs text-red-600 font-bold">{msg}</p>}
          <button
            className="rounded-[10px] bg-[#CC8400] hover:bg-[#B37400] text-white px-4 py-3 font-extrabold w-full text-sm transition"
            onClick={() => {
              sessionStorage.setItem('ak', key);
              setAuthKey(key);
              loadAll(key);
            }}
          >
            دخول للوحة التحكم
          </button>
          <a href="#" className="block text-center text-xs text-[#CC8400] font-bold">
            العودة إلى المتجر
          </a>
        </div>
      </div>
    );
  }

  const act = async (f: () => Promise<any>) => {
    try {
      setMsg('');
      await f();
      await loadAll();
    } catch (e) {
      setMsg(String(e));
    }
  };

  const shiftMs = new Date(shiftStart).getTime() || 0;
  const inCurrentShift = (o: any) => {
    const t = Math.max(parseDbDate(o.delivered_at), parseDbDate(o.created));
    return t >= shiftMs;
  };

  // 4 Operational Shift Queues
  // 1) New incoming orders: includes previous shifts & upcoming dates!
  const newIncomingOrders = orders.filter((o) => o.status === 'received');
  // 2) Preparing in current shift (or any active preparing)
  const preparingOrders = orders.filter((o) => o.status === 'preparing');
  // 3) Out with delivery (on_the_way)
  const onTheWayOrders = orders.filter((o) => o.status === 'on_the_way');
  // 4) Delivered in current shift
  const deliveredShiftOrders = orders.filter(
    (o) => (o.status === 'delivered' || o.status === 'returned') && inCurrentShift(o)
  );
  const shiftRevenue = deliveredShiftOrders.reduce((a, o) => a + (Number(o.total) || 0), 0);

  // Fleet & Returns
  const readyUnits = units.filter((u) => u.status === 'ready');
  const customerUnits = units.filter((u) => u.status === 'with_customer');
  const inShopUnits = units.filter((u) => u.status === 'in_shop');
  const pendingReturns = orders.filter(
    (o) => (o.kind === 'delivery' || o.kind === 'mixed') && o.status === 'delivered'
  );
  const filteredUnits = units.filter((u) => !unitF || u.status === unitF);
  const cfg = TABS[tab];

  const renderOrderCard = (o: any) => {
    const flow = o.kind === 'delivery' || o.kind === 'mixed' ? NEXT_DELIVERY : NEXT_SHOP;
    const nextStates = flow[o.status] || [];
    const createdMs = parseDbDate(o.created);

    return (
      <div key={o.id} className="surface-card p-4 space-y-3 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-extrabold text-base" dir="ltr">
                #{o.order_code || o.id}
              </span>
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-[6px] ${
                  o.kind === 'delivery' || o.kind === 'mixed'
                    ? 'bg-[#CC8400]/15 text-[#CC8400]'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                }`}
              >
                {o.kind === 'delivery' ? 'شيشة جاهزة' : o.kind === 'mixed' ? 'تأجير + متجر' : 'طلب متجر'}
              </span>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-[6px] bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                {ORDER_STATUS_LABEL[o.status] || o.status}
              </span>
            </div>

            {/* Order Creation Time & Requested Delivery Time */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1 font-bold">
                <Clock size={12} className="text-[#CC8400]" />
                وقت الطلب: {fmtDateTime(createdMs)}
              </span>
              {o.delivery_time && (
                <span className="inline-flex items-center gap-1 font-bold text-[#CC8400]">
                  <CalendarClock size={12} />
                  موعد التوصيل: {o.delivery_time}
                </span>
              )}
              {o.rental_hours && (
                <span className="font-bold">· مدة الإيجار: {formatNum(o.rental_hours)} ساعات</span>
              )}
            </div>
          </div>

          <div className="text-left">
            <div className="font-extrabold text-base text-[#CC8400]">{formatPrice(o.total)}</div>
            <div className="text-[11px] text-[var(--text-muted)]">
              شحن {formatPrice(o.ship)}
              {o.discount > 0 ? ` · خصم ${formatPrice(o.discount)}` : ''}
            </div>
          </div>
        </div>

        {/* Customer Info */}
        <div className="surface-alt rounded-[12px] p-3 text-xs space-y-1 border border-[var(--border-c)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-extrabold text-sm">{o.customer_name || 'عميل'}</span>
            <a href={`tel:${o.phone}`} dir="ltr" className="text-[#CC8400] font-extrabold inline-flex items-center gap-1">
              <Phone size={12} /> {o.phone}
            </a>
          </div>
          <div className="flex items-start gap-1.5 text-[var(--text-muted)]">
            <MapPin size={13} className="text-[#CC8400] shrink-0 mt-0.5" />
            <span>
              {o.zone_name ? `${o.zone_name} — ` : ''}
              {o.address}
            </span>
          </div>
          {o.notes && <div className="text-[#CC8400] font-bold pt-0.5">ملاحظات: {o.notes}</div>}
        </div>

        {/* Items Breakdown */}
        {o.items && o.items.length > 0 && (
          <div className="divide-y divide-[var(--border-c)] text-xs border-t border-[var(--border-c)] pt-2">
            {o.items.map((it: any, idx: number) => (
              <div key={idx} className="py-1.5 flex justify-between">
                <span>
                  {it.name} × {formatNum(it.qty)}
                </span>
                <span className="font-bold">{formatPrice(it.price * it.qty)}</span>
              </div>
            ))}
          </div>
        )}

        {/* Assigned Units */}
        {o.assigned_units && o.assigned_units.length > 0 && (
          <div className="flex flex-wrap gap-1.5 items-center text-xs bg-[#CC8400]/10 p-2 rounded-[10px]">
            <span className="font-bold text-[#CC8400]">الشيش المخصصة:</span>
            {o.assigned_units.map((u: any) => (
              <span key={u.id} className="bg-[var(--bg-card)] border border-[#CC8400]/40 px-2 py-0.5 rounded-[6px] font-extrabold">
                {u.code}
              </span>
            ))}
          </div>
        )}

        {/* Action Buttons */}
        {nextStates.length > 0 && o.status !== 'delivered' && (
          <div className="flex flex-wrap gap-2 pt-1">
            {nextStates.map((n) => (
              <button
                key={n}
                onClick={() => act(() => call(`orders/${o.id}/status`, 'PATCH', { status: n }))}
                className={`text-xs font-extrabold rounded-[10px] px-4 py-2 text-white flex items-center gap-1.5 transition ${
                  n === 'cancelled'
                    ? 'bg-red-600 hover:bg-red-700'
                    : n === 'on_the_way'
                    ? 'bg-[#CC8400] hover:bg-[#B37400]'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {ACTION_LABEL[n] || ORDER_STATUS_LABEL[n]}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen surface-alt pb-12">
      <header
        style={{ backgroundColor: 'var(--bg-header)' }}
        className="sticky top-0 z-20 border-b border-[var(--border-c)] px-4 py-3 backdrop-blur"
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HookahIcon className="text-[#CC8400]" size={22} />
            <h1 className="text-base sm:text-lg font-extrabold">لوحة إدارة العمليات والوردية</h1>
          </div>
          <div className="flex items-center gap-2">
            <a href="#" className="text-xs font-bold text-[#CC8400] bg-[#CC8400]/10 px-3 py-1.5 rounded-[10px]">
              المتجر
            </a>
            <button onClick={() => loadAll()} className="p-2 rounded-[10px] surface-card" title="تحديث">
              <RefreshCw size={16} />
            </button>
            <button
              onClick={() => {
                sessionStorage.removeItem('ak');
                setKey('');
                setAuthKey('');
                setOk(false);
              }}
              className="p-2 rounded-[10px] surface-card text-red-600"
              title="خروج"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto p-4 space-y-5">
        {/* Shift Bar + KPIs */}
        <div className="surface-card p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="text-xs text-[var(--text-muted)] font-bold">الوردية الحالية تبدأ من:</div>
            <div className="text-sm font-extrabold text-[#CC8400]">{fmtDateTime(shiftMs)}</div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShiftStart(startOfTodayIso())}
              className="text-xs font-bold px-3 py-2 rounded-[10px] border border-[var(--border-c)] hover:border-[#CC8400]"
            >
              وردية اليوم (١٢ ص)
            </button>
            <button
              type="button"
              onClick={() => setShiftStart(new Date().toISOString())}
              className="text-xs font-extrabold px-3.5 py-2 rounded-[10px] bg-[#0F172A] text-white"
            >
              بدء وردية جديدة الآن
            </button>
          </div>
        </div>

        {/* 4 Shift Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="surface-card p-4 border-r-4 border-r-[#CC8400]">
            <div className="text-xs font-bold text-[var(--text-muted)] flex items-center gap-1.5">
              <Inbox size={14} className="text-[#CC8400]" /> طلبات جديدة واردة
            </div>
            <div className="text-2xl font-extrabold mt-1">{formatNum(newIncomingOrders.length)}</div>
          </div>
          <div className="surface-card p-4 border-r-4 border-r-sky-600">
            <div className="text-xs font-bold text-[var(--text-muted)] flex items-center gap-1.5">
              <ChefHat size={14} className="text-sky-600" /> قيد التجهيز
            </div>
            <div className="text-2xl font-extrabold mt-1">{formatNum(preparingOrders.length)}</div>
          </div>
          <div className="surface-card p-4 border-r-4 border-r-amber-500">
            <div className="text-xs font-bold text-[var(--text-muted)] flex items-center gap-1.5">
              <Truck size={14} className="text-amber-500" /> في الطريق للعميل
            </div>
            <div className="text-2xl font-extrabold mt-1">{formatNum(onTheWayOrders.length)}</div>
          </div>
          <div className="surface-card p-4 border-r-4 border-r-emerald-600">
            <div className="text-xs font-bold text-[var(--text-muted)] flex items-center gap-1.5">
              <PackageCheck size={14} className="text-emerald-600" /> تم تسليمها بالوردية
            </div>
            <div className="flex items-baseline justify-between mt-1">
              <span className="text-2xl font-extrabold">{formatNum(deliveredShiftOrders.length)}</span>
              <span className="text-xs font-extrabold text-emerald-600">{formatPrice(shiftRevenue)}</span>
            </div>
          </div>
        </div>

        {/* Main Navigation Tabs */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {[
            ['orders', `عمليات الوردية (${formatNum(newIncomingOrders.length + preparingOrders.length + onTheWayOrders.length)})`],
            ['returns', `بانتظار الاسترجاع (${formatNum(pendingReturns.length)})`],
            ['units', `أسطول الشيش (${formatNum(units.length)})`],
            ...Object.entries(TABS).map(([k, v]) => [k, v.label]),
          ].map(([k, l]) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              className={`whitespace-nowrap px-4 py-2 rounded-[10px] text-xs sm:text-sm font-bold border transition ${
                tab === k
                  ? 'bg-[#CC8400] text-white border-[#CC8400]'
                  : 'surface-card hover:border-[#CC8400]'
              }`}
            >
              {l}
            </button>
          ))}
        </div>

        {msg && (
          <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 text-red-700 rounded-[12px] p-3 text-xs font-bold">
            {msg}
          </div>
        )}

        {/* ==================== SHIFT OPERATIONS (4 SECTIONS) ==================== */}
        {tab === 'orders' && (
          <div className="space-y-6">
            {/* Section 1: New Incoming Orders (ALL shifts + upcoming dates) */}
            <section className="space-y-3">
              <div className="flex items-center justify-between bg-[#CC8400]/10 border border-[#CC8400]/30 rounded-[12px] px-4 py-2.5">
                <h2 className="font-extrabold text-sm sm:text-base flex items-center gap-2 text-[#CC8400]">
                  <Inbox size={18} />
                  <span>١. الطلبات الجديدة الواردة (تشمل الورديات السابقة والتواريخ القادمة)</span>
                </h2>
                <span className="bg-[#CC8400] text-white text-xs font-extrabold px-2.5 py-0.5 rounded-[6px]">
                  {formatNum(newIncomingOrders.length)}
                </span>
              </div>
              {newIncomingOrders.length === 0 ? (
                <div className="surface-card p-6 text-center text-xs text-[var(--text-muted)]">
                  لا توجد طلبات جديدة واردة حالياً.
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {newIncomingOrders.map(renderOrderCard)}
                </div>
              )}
            </section>

            {/* Section 2: Preparing */}
            <section className="space-y-3">
              <div className="flex items-center justify-between bg-sky-500/10 border border-sky-500/30 rounded-[12px] px-4 py-2.5">
                <h2 className="font-extrabold text-sm sm:text-base flex items-center gap-2 text-sky-700 dark:text-sky-300">
                  <ChefHat size={18} />
                  <span>٢. طلبات تم بدء التجهيز</span>
                </h2>
                <span className="bg-sky-600 text-white text-xs font-extrabold px-2.5 py-0.5 rounded-[6px]">
                  {formatNum(preparingOrders.length)}
                </span>
              </div>
              {preparingOrders.length === 0 ? (
                <div className="surface-card p-6 text-center text-xs text-[var(--text-muted)]">
                  لا توجد طلبات قيد التجهيز حالياً.
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {preparingOrders.map(renderOrderCard)}
                </div>
              )}
            </section>

            {/* Section 3: With Delivery (On the Way) */}
            <section className="space-y-3">
              <div className="flex items-center justify-between bg-amber-500/10 border border-amber-500/30 rounded-[12px] px-4 py-2.5">
                <h2 className="font-extrabold text-sm sm:text-base flex items-center gap-2 text-amber-700 dark:text-amber-300">
                  <Truck size={18} />
                  <span>٣. طلبات سُلمت للدليفري (في الطريق للعميل)</span>
                </h2>
                <span className="bg-amber-600 text-white text-xs font-extrabold px-2.5 py-0.5 rounded-[6px]">
                  {formatNum(onTheWayOrders.length)}
                </span>
              </div>
              {onTheWayOrders.length === 0 ? (
                <div className="surface-card p-6 text-center text-xs text-[var(--text-muted)]">
                  لا توجد طلبات في الطريق حالياً.
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {onTheWayOrders.map(renderOrderCard)}
                </div>
              )}
            </section>

            {/* Section 4: Delivered in Current Shift */}
            <section className="space-y-3">
              <div className="flex items-center justify-between bg-emerald-500/10 border border-emerald-500/30 rounded-[12px] px-4 py-2.5">
                <h2 className="font-extrabold text-sm sm:text-base flex items-center gap-2 text-emerald-700 dark:text-emerald-300">
                  <PackageCheck size={18} />
                  <span>٤. الطلبات التي تم تسليمها (الوردية الحالية)</span>
                </h2>
                <span className="bg-emerald-600 text-white text-xs font-extrabold px-2.5 py-0.5 rounded-[6px]">
                  {formatNum(deliveredShiftOrders.length)}
                </span>
              </div>
              {deliveredShiftOrders.length === 0 ? (
                <div className="surface-card p-6 text-center text-xs text-[var(--text-muted)]">
                  لم يتم تسليم طلبات في هذه الوردية بعد.
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {deliveredShiftOrders.map(renderOrderCard)}
                </div>
              )}
            </section>
          </div>
        )}

        {/* ==================== PENDING RETURNS TAB ==================== */}
        {tab === 'returns' && (
          <div className="space-y-3">
            {pendingReturns.length === 0 ? (
              <div className="surface-card p-8 text-center text-[var(--text-muted)] text-sm">
                لا توجد شيش في انتظار الاسترجاع حالياً.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {pendingReturns.map((o) => {
                  const startStr = o.delivered_at || o.created;
                  const startMs = parseDbDate(startStr) || now;
                  const elapsedMs = Math.max(0, now - startMs);
                  const limitMs = (Number(o.rental_hours) || 4) * 3600000;
                  const remainingMs = limitMs - elapsedMs;
                  const overdue = remainingMs < 0;
                  const pct = Math.min(100, Math.round((elapsedMs / limitMs) * 100));

                  return (
                    <div
                      key={o.id}
                      className={`surface-card p-4 space-y-3 ${
                        overdue ? 'border-red-400 ring-1 ring-red-300' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-base" dir="ltr">
                              #{o.order_code || o.id}
                            </span>
                            <span className="text-[11px] font-bold bg-[#CC8400]/15 text-[#CC8400] px-2 py-0.5 rounded-[6px]">
                              لدى العميل
                            </span>
                          </div>
                          <div className="text-xs font-bold mt-1">{o.customer_name || 'عميل'}</div>
                          <a href={`tel:${o.phone}`} dir="ltr" className="text-xs font-bold text-[#CC8400] inline-flex items-center gap-1">
                            <Phone size={12} /> {o.phone}
                          </a>
                        </div>
                        <div className="text-left">
                          <div className="text-[11px] text-[var(--text-muted)]">مدة الإيجار</div>
                          <div className="font-extrabold text-sm">{formatNum(o.rental_hours || 4)} ساعات</div>
                        </div>
                      </div>

                      <div className="text-xs text-[var(--text-muted)] surface-alt rounded-[10px] p-2.5 flex items-start gap-1.5">
                        <MapPin size={14} className="text-[#CC8400] shrink-0 mt-0.5" />
                        <span>
                          {o.zone_name ? `${o.zone_name} — ` : ''}
                          {o.address}
                        </span>
                      </div>

                      {o.assigned_units && o.assigned_units.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 items-center text-xs">
                          <span className="font-bold text-[var(--text-muted)]">الشيش:</span>
                          {o.assigned_units.map((u: any) => (
                            <span key={u.id} className="bg-[#CC8400]/10 border border-[#CC8400]/40 text-[#CC8400] px-2 py-0.5 rounded-[6px] font-extrabold">
                              {u.code}
                            </span>
                          ))}
                        </div>
                      )}

                      <div
                        className={`rounded-[12px] p-3 space-y-2 border ${
                          overdue ? 'bg-red-500/10 border-red-300 text-red-700 dark:text-red-300' : 'surface-alt border-[var(--border-c)]'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold flex items-center gap-1">
                            <Clock size={14} className="text-[#CC8400]" /> منذ الاستلام:
                          </span>
                          <span dir="ltr" className="font-extrabold text-base tabular-nums">
                            {fmtDuration(elapsedMs)}
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${overdue ? 'bg-red-600' : 'bg-[#CC8400]'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[11px] font-bold">
                          <span>وقت التسليم: {new Date(startMs).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}</span>
                          <span dir="ltr">
                            {overdue ? `متأخر +${fmtDuration(-remainingMs)}` : `متبقي ${fmtDuration(remainingMs)}`}
                          </span>
                        </div>
                      </div>

                      <button
                        onClick={() => act(() => call(`orders/${o.id}/status`, 'PATCH', { status: 'returned' }))}
                        className="w-full rounded-[10px] bg-sky-700 hover:bg-sky-800 text-white py-2.5 px-4 text-xs font-extrabold flex items-center justify-center gap-1.5"
                      >
                        <RotateCcw size={15} /> تم الاسترجاع للمحل
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ==================== SHISHA FLEET UNITS TAB ==================== */}
        {tab === 'units' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {[
                ['', `الكل (${formatNum(units.length)})`],
                ['ready', `جاهزة للخروج (${formatNum(readyUnits.length)})`],
                ['with_customer', `لدى العملاء (${formatNum(customerUnits.length)})`],
                ['in_shop', `في المحل / تجهيز (${formatNum(inShopUnits.length)})`],
              ].map(([val, label]) => (
                <button
                  key={val}
                  onClick={() => setUnitF(val as any)}
                  className={`px-3.5 py-2 rounded-[10px] text-xs font-bold border ${
                    unitF === val ? 'bg-[#CC8400] text-white border-[#CC8400]' : 'surface-card'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredUnits.map((u) => (
                <div key={u.id} className="surface-card p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-sm">{u.code}</span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-[6px] ${
                            u.status === 'ready'
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : u.status === 'with_customer'
                              ? 'bg-[#CC8400]/15 text-[#CC8400]'
                              : 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                          }`}
                        >
                          {UNIT_STATUS_LABEL[u.status]}
                        </span>
                      </div>
                      <div className="text-xs font-bold mt-0.5">{u.name}</div>
                      {u.branch_name && <div className="text-[11px] text-[var(--text-muted)]">{u.branch_name}</div>}
                    </div>
                  </div>

                  {u.status === 'with_customer' && u.current_order_id && (
                    <div className="surface-alt rounded-[10px] p-2.5 text-xs space-y-1 border border-[var(--border-c)]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold">
                          طلب #{u.order_code || u.current_order_id} {u.customer_name ? `— ${u.customer_name}` : ''}
                        </span>
                        {u.order_status && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-[6px] bg-[#CC8400]/15 text-[#CC8400]">
                            {ORDER_STATUS_LABEL[u.order_status] || u.order_status}
                          </span>
                        )}
                      </div>
                      {u.order_phone && (
                        <a href={`tel:${u.order_phone}`} dir="ltr" className="text-[#CC8400] font-bold block">
                          📞 {u.order_phone}
                        </a>
                      )}
                      {u.order_address && <div className="text-[var(--text-muted)]">{u.order_address}</div>}
                    </div>
                  )}

                  {u.notes && u.status !== 'with_customer' && (
                    <p className="text-[11px] text-[var(--text-muted)] surface-alt rounded-[8px] p-2">{u.notes}</p>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    {u.status === 'in_shop' && (
                      <button
                        onClick={() =>
                          act(() =>
                            call(`admin/units/${u.id}`, 'PATCH', {
                              status: 'ready',
                              notes: 'نظيفة ومعقمة وجاهزة للخروج',
                            })
                          )
                        }
                        className="flex-1 rounded-[10px] bg-emerald-600 text-white py-2 px-3 text-xs font-bold"
                      >
                        تجهيز للخروج
                      </button>
                    )}
                    {u.status === 'ready' && (
                      <button
                        onClick={() =>
                          act(() =>
                            call(`admin/units/${u.id}`, 'PATCH', {
                              status: 'in_shop',
                              notes: 'في المحل للفحص والتنظيف',
                            })
                          )
                        }
                        className="flex-1 rounded-[10px] bg-sky-700 text-white py-2 px-3 text-xs font-bold"
                      >
                        نقل للمحل (تجهيز)
                      </button>
                    )}
                    {u.status === 'with_customer' && (
                      <button
                        onClick={() =>
                          act(() =>
                            call(`admin/units/${u.id}`, 'PATCH', {
                              status: 'in_shop',
                              notes: 'عادت من العميل — تحتاج تنظيف وتعقيم',
                            })
                          )
                        }
                        className="flex-1 rounded-[10px] bg-[#CC8400] text-white py-2 px-3 text-xs font-bold flex items-center justify-center gap-1"
                      >
                        <RotateCcw size={13} /> استرجاع للمحل
                      </button>
                    )}
                    {u.status !== 'with_customer' && (
                      <button
                        onClick={() => window.confirm('حذف هذه الشيشة؟') && act(() => call(`admin/units/${u.id}`, 'DELETE'))}
                        className="p-2 rounded-[10px] bg-red-50 dark:bg-red-950/30 text-red-600"
                        title="حذف"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="surface-card p-4 space-y-3">
              <h3 className="font-extrabold text-sm">إضافة شيشة جديدة للأسطول</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <input
                  className="border border-[var(--border-c)] bg-[var(--bg-card)] rounded-[10px] p-2 text-xs"
                  placeholder="الكود (مثال: SH-107)"
                  value={newUnit.code}
                  onChange={(e) => setNewUnit({ ...newUnit, code: e.target.value })}
                />
                <input
                  className="border border-[var(--border-c)] bg-[var(--bg-card)] rounded-[10px] p-2 text-xs"
                  placeholder="الاسم (مثال: شيشة ستانلس #107)"
                  value={newUnit.name}
                  onChange={(e) => setNewUnit({ ...newUnit, name: e.target.value })}
                />
                <input
                  type="number"
                  className="border border-[var(--border-c)] bg-[var(--bg-card)] rounded-[10px] p-2 text-xs"
                  placeholder="رقم الفرع (1)"
                  value={newUnit.branch_id}
                  onChange={(e) => setNewUnit({ ...newUnit, branch_id: +e.target.value })}
                />
                <button
                  onClick={() =>
                    act(async () => {
                      await call('admin/units', 'POST', newUnit);
                      setNewUnit({ code: '', name: '', branch_id: 1, status: 'ready' });
                    })
                  }
                  className="rounded-[10px] bg-[#CC8400] text-white text-xs font-bold py-2 px-3 flex items-center justify-center gap-1"
                >
                  <Plus size={14} /> إضافة شيشة
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ==================== GENERIC CRUD TABS ==================== */}
        {cfg && (
          <div className="overflow-x-auto surface-card p-3">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[var(--border-c)] text-[var(--text-muted)]">
                  <th className="p-2">#</th>
                  {tab === 'products' && <th className="p-2">صورة</th>}
                  {cfg.cols.map((c) => (
                    <th key={c[0]} className="p-2 text-right whitespace-nowrap">
                      {c[1]}
                    </th>
                  ))}
                  <th className="p-2">إجراء</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={r.id ?? 'n' + i} className="border-b border-[var(--border-c)]">
                    <td className="p-1.5 font-bold">{r.id || 'جديد'}</td>
                    {tab === 'products' && (
                      <td className="p-1.5">
                        {r.image && <img src={r.image} alt="" className="w-9 h-9 rounded-lg object-cover bg-[#0F172A]" />}
                      </td>
                    )}
                    {cfg.cols.map(([k]) => (
                      <td key={k} className="p-1">
                        <input
                          className="border border-[var(--border-c)] bg-[var(--bg-card)] rounded-[8px] p-1.5 w-full min-w-24"
                          value={r[k] ?? ''}
                          onChange={(e) => setRows(rows.map((row, j) => (j === i ? { ...row, [k]: e.target.value } : row)))}
                        />
                      </td>
                    ))}
                    <td className="p-1.5 whitespace-nowrap">
                      <button
                        title="حفظ"
                        className="p-1.5 text-emerald-700 bg-emerald-50 rounded-lg"
                        onClick={() => act(() => (r.id ? call(`admin/${tab}/${r.id}`, 'PUT', r) : call(`admin/${tab}`, 'POST', r)))}
                      >
                        <Save size={15} />
                      </button>
                      <button
                        title="حذف"
                        className="mr-1.5 p-1.5 text-red-700 bg-red-50 rounded-lg"
                        onClick={() =>
                          r.id
                            ? window.confirm('تأكيد الحذف؟') && act(() => call(`admin/${tab}/${r.id}`, 'DELETE'))
                            : setRows(rows.filter((_, j) => j !== i))
                        }
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button
              className="mt-3 flex gap-1.5 items-center text-xs font-bold text-[#CC8400] bg-[#CC8400]/10 px-3 py-2 rounded-[10px]"
              onClick={() => setRows([...rows, {}])}
            >
              <Plus size={15} /> إضافة صف جديد
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
