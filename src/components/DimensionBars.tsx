import { DIMENSIONS, type DimensionKey } from '../../shared/scoring';
import { DIMENSION_COLOR } from '../utils/dimensions';
import { cn } from '../utils/cn';
import { ChangeBadge } from './TrendBadge';

interface DimensionBarsProps {
  scores: Record<DimensionKey, number>;
  deltas?: Record<DimensionKey, number> | null;
  className?: string;
  dense?: boolean;
}

export function DimensionBars({ scores, deltas, className, dense }: DimensionBarsProps) {
  return (
    <dl className={cn(dense ? 'space-y-2' : 'space-y-3', className)}>
      {DIMENSIONS.map(({ key, label }) => (
        <div key={key} className="grid grid-cols-[7.5rem_1fr_auto] items-center gap-3 sm:grid-cols-[8.5rem_1fr_auto]">
          <dt className="truncate text-[13px] text-slate-600">{label}</dt>
          <dd className="h-2 overflow-hidden rounded-full bg-slate-100" aria-hidden>
            <div className={cn('h-full rounded-full', DIMENSION_COLOR[key])} style={{ width: `${(scores[key] / 5) * 100}%` }} />
          </dd>
          <dd className="flex items-center justify-end gap-2">
            <span className="tabular text-[13px] font-semibold text-slate-900">
              {Number.isInteger(scores[key]) ? scores[key] : scores[key].toFixed(1)}
              <span className="font-normal text-slate-400">/5</span>
            </span>
            {deltas && <ChangeBadge delta={deltas[key]} threshold={0.5} compact className="min-w-12 justify-center" />}
          </dd>
        </div>
      ))}
    </dl>
  );
}
