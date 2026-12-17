import { ArrowDownRight, ArrowUpRight, Minus, Quote, Star } from 'lucide-react';
import type { ReactNode } from 'react';
import { formatMonthLong } from '../../shared/months';
import { DIMENSIONS, sortByMonth, type DimensionKey } from '../../shared/scoring';
import type { Review } from '../types';
import { cn } from '../utils/cn';
import { changeDirection, formatDate } from '../utils/format';
import { DimensionBars } from './DimensionBars';
import { ScoreBadge } from './ScoreBadge';
import { ChangeBadge } from './TrendBadge';

interface ReviewTimelineProps {
  reviews: Review[];
  order: 'newest' | 'oldest';
  /** Optional per-review actions (edit/delete for managers). */
  renderActions?: (review: Review) => ReactNode;
}

const MARKER = {
  improved: { Icon: ArrowUpRight, className: 'bg-emerald-50 text-emerald-600 ring-emerald-200' },
  declined: { Icon: ArrowDownRight, className: 'bg-rose-50 text-rose-600 ring-rose-200' },
  stable: { Icon: Minus, className: 'bg-slate-50 text-slate-500 ring-slate-200' },
  first: { Icon: Star, className: 'bg-brand-50 text-brand-600 ring-brand-200' },
} as const;

/** Chronological review history; each entry is compared with the review before it. */
export function ReviewTimeline({ reviews, order, renderActions }: ReviewTimelineProps) {
  const ascending = sortByMonth(reviews);
  const entries = ascending.map((review, index) => {
    const previous = index > 0 ? ascending[index - 1] : null;
    const delta = previous ? review.overall_score - previous.overall_score : null;
    const dimensionDeltas = previous
      ? (Object.fromEntries(DIMENSIONS.map(({ key }) => [key, review[key] - previous[key]])) as Record<DimensionKey, number>)
      : null;
    return { review, previous, delta, dimensionDeltas };
  });
  if (order === 'newest') entries.reverse();

  return (
    <ol className="relative space-y-4">
      {entries.map(({ review, previous, delta, dimensionDeltas }, index) => {
        const marker = MARKER[changeDirection(delta) ?? 'first'];
        const edited = new Date(review.updated_at).getTime() - new Date(review.created_at).getTime() > 60_000;
        return (
          <li key={review.id} className="relative pl-10 sm:pl-12">
            {index < entries.length - 1 && (
              <span aria-hidden className="absolute top-9 bottom-[-1rem] left-[15px] w-px bg-slate-200 sm:left-[19px]" />
            )}
            <span
              aria-hidden
              className={cn(
                'absolute top-4 left-0 flex size-8 items-center justify-center rounded-full ring-1 sm:size-10',
                marker.className,
              )}
            >
              <marker.Icon className="size-4" />
            </span>

            <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-card sm:p-5">
              <header className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-[15px] font-semibold text-slate-900">{formatMonthLong(review.review_month)}</h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Submitted {formatDate(review.created_at)}
                    {edited && <> · Edited {formatDate(review.updated_at)}</>}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <ChangeBadge delta={delta} />
                  <ScoreBadge score={review.overall_score} size="md" />
                  {renderActions?.(review)}
                </div>
              </header>

              <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,20rem)_1fr] lg:gap-6">
                <DimensionBars scores={review} deltas={dimensionDeltas} dense />
                <blockquote className="relative rounded-lg bg-slate-50 px-4 py-3 text-sm leading-relaxed text-slate-700">
                  <Quote className="absolute top-3 left-3 size-3.5 text-slate-300" aria-hidden />
                  <p className="pl-5 whitespace-pre-line">{review.manager_comment}</p>
                </blockquote>
              </div>
              {previous && (
                <p className="sr-only">
                  Compared with {formatMonthLong(previous.review_month)}: overall {changeDirection(delta)}.
                </p>
              )}
            </article>
          </li>
        );
      })}
    </ol>
  );
}
