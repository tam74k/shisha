import { Minus, Plus } from 'lucide-react';
import { formatNum } from '../utils/format';

export default function QtyStepper({
  value,
  min = 1,
  max = 99,
  onChange,
  compact = false,
}: {
  value: number;
  min?: number;
  max?: number;
  onChange: (next: number) => void;
  compact?: boolean;
}) {
  const btnCls = compact
    ? 'w-7 h-7 flex items-center justify-center rounded-[8px] border border-[var(--border-c)] bg-[var(--bg-card)] hover:border-[#CC8400] transition'
    : 'w-9 h-9 flex items-center justify-center rounded-[10px] border border-[var(--border-c)] bg-[var(--bg-card)] hover:border-[#CC8400] transition';
  const boxCls = compact
    ? 'min-w-8 h-7 px-2 flex items-center justify-center rounded-[8px] border border-[var(--border-c)] text-xs font-extrabold'
    : 'min-w-11 h-9 px-3 flex items-center justify-center rounded-[10px] border border-[var(--border-c)] text-sm font-extrabold';

  return (
    <div className="inline-flex items-center gap-1.5 select-none">
      <button
        type="button"
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        className={`${btnCls} disabled:opacity-40`}
        aria-label="إنقاص الكمية"
      >
        <Minus size={compact ? 13 : 15} />
      </button>
      <span className={boxCls}>{formatNum(value)}</span>
      <button
        type="button"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        className={`${btnCls} disabled:opacity-40`}
        aria-label="زيادة الكمية"
      >
        <Plus size={compact ? 13 : 15} />
      </button>
    </div>
  );
}
