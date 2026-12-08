import { Star } from 'lucide-react';
import { formatNum } from '../utils/format';

export default function Stars({
  rating = 4.5,
  count,
  showText = true,
  size = 14,
}: {
  rating?: number;
  count?: number;
  showText?: boolean;
  size?: number;
}) {
  const full = Math.round(rating);
  return (
    <div className="inline-flex items-center gap-1.5">
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star
            key={i}
            size={size}
            className={i <= full ? 'fill-[#FBBF24] text-[#FBBF24]' : 'text-gray-300 dark:text-gray-600'}
          />
        ))}
      </div>
      {showText && (
        <span className="text-xs text-[var(--text-muted)] font-semibold">
          ({rating.toFixed(1).replace('.', '٫')})
          {typeof count === 'number' && ` · ${formatNum(count)}`}
        </span>
      )}
    </div>
  );
}
