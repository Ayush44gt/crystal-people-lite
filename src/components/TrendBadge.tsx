import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import type { ChangeDirection, TrendDirection } from '../../shared/scoring';
import { cn } from '../utils/cn';
import { changeDirection, formatDelta } from '../utils/format';

const STYLES: Record<ChangeDirection, { label: string; className: string; Icon: typeof Minus }> = {
  improved: { label: 'Improved', className: 'bg-emerald-50 text-emerald-700 ring-emerald-200', Icon: ArrowUpRight },
  declined: { label: 'Declined', className: 'bg-rose-50 text-rose-700 ring-rose-200', Icon: ArrowDownRight },
  stable: { label: 'Stable', className: 'bg-slate-100 text-slate-600 ring-slate-200', Icon: Minus },
};

interface ChangeBadgeProps {
  delta: number | null | undefined;
  /** Show the numeric change next to the label. */
  showValue?: boolean;
  /** Integer dimension scores: any one-point move counts. */
  threshold?: number;
  className?: string;
  compact?: boolean;
}

/** Month-over-month change: icon + text + colour so it never relies on colour alone. */
export function ChangeBadge({ delta, showValue = true, threshold, className, compact }: ChangeBadgeProps) {
  const direction = changeDirection(delta, threshold);
  if (!direction || delta === null || delta === undefined) {
    return compact ? null : <span className={cn('text-xs text-slate-400', className)}>First review</span>;
  }
  const { label, className: tone, Icon } = STYLES[direction];
  return (
    <span
      className={cn(
        'tabular inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset',
        tone,
        className,
      )}
    >
      <Icon className="size-3.5" aria-hidden />
      {compact ? formatDelta(delta) : label}
      {!compact && showValue && direction !== 'stable' && <span className="opacity-80">{formatDelta(delta)}</span>}
    </span>
  );
}

const TREND_STYLES: Record<TrendDirection, { label: string; className: string; Icon: typeof Minus }> = {
  improving: { ...STYLES.improved, label: 'Improving' },
  declining: { ...STYLES.declined, label: 'Declining' },
  stable: { ...STYLES.stable, label: 'Stable' },
  insufficient_data: { label: 'Not enough data', className: 'bg-slate-50 text-slate-500 ring-slate-200', Icon: Minus },
};

/** Multi-month trend verdict (from the shared least-squares trend). */
export function TrendBadge({ direction, className }: { direction: TrendDirection; className?: string }) {
  const { label, className: tone, Icon } = TREND_STYLES[direction];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset',
        tone,
        className,
      )}
    >
      <Icon className="size-3.5" aria-hidden />
      {label}
    </span>
  );
}
