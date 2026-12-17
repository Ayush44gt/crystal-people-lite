import { cn } from '../utils/cn';
import { formatScore, scoreTone, TONE_LABEL, type ScoreTone } from '../utils/format';

const TONE_CLASSES: Record<ScoreTone, string> = {
  excellent: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  good: 'bg-brand-50 text-brand-800 ring-brand-200',
  fair: 'bg-amber-50 text-amber-800 ring-amber-200',
  low: 'bg-rose-50 text-rose-800 ring-rose-200',
};

interface ScoreBadgeProps {
  score: number | null | undefined;
  size?: 'sm' | 'md';
  className?: string;
}

/** Overall score pill. Colour is paired with an accessible label, never used alone. */
export function ScoreBadge({ score, size = 'sm', className }: ScoreBadgeProps) {
  if (score === null || score === undefined) {
    return <span className={cn('text-sm text-slate-400', className)}>—</span>;
  }
  const tone = scoreTone(score);
  return (
    <span
      title={`${TONE_LABEL[tone]} (${formatScore(score)} out of 5)`}
      className={cn(
        'tabular inline-flex items-center justify-center rounded-md font-semibold ring-1 ring-inset',
        size === 'sm' ? 'min-w-10 px-1.5 py-0.5 text-xs' : 'min-w-12 px-2 py-1 text-sm',
        TONE_CLASSES[tone],
        className,
      )}
    >
      {formatScore(score)}
      <span className="sr-only"> out of 5, {TONE_LABEL[tone]}</span>
    </span>
  );
}
