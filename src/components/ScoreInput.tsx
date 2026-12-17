import { SCORE_LABELS, type DimensionMeta } from '../../shared/scoring';
import { cn } from '../utils/cn';

interface ScoreInputProps {
  dimension: DimensionMeta;
  value: number | null;
  onChange: (value: number) => void;
  error?: string | null;
}

/** Accessible 1–5 rating: a native radio group styled as segmented buttons (arrow keys work). */
export function ScoreInput({ dimension, value, onChange, error }: ScoreInputProps) {
  const name = `score-${dimension.key}`;
  return (
    <fieldset aria-describedby={`${name}-desc`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <legend className="text-sm font-medium text-slate-800">{dimension.label}</legend>
        <span className={cn('text-xs', value ? 'font-medium text-slate-700' : 'text-slate-400')} aria-live="polite">
          {value ? SCORE_LABELS[value] : 'Not scored yet'}
        </span>
      </div>
      <p id={`${name}-desc`} className="mt-0.5 text-xs text-slate-500">
        {dimension.description}
      </p>
      <div className="mt-2.5 grid grid-cols-5 gap-1.5">
        {[1, 2, 3, 4, 5].map((score) => {
          const checked = value === score;
          return (
            <label
              key={score}
              className={cn(
                'relative flex h-11 cursor-pointer items-center justify-center rounded-lg border text-sm font-semibold transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-300',
                checked
                  ? 'border-brand-600 bg-brand-700 text-white shadow-sm'
                  : error
                    ? 'border-rose-300 bg-white text-slate-700 hover:bg-rose-50'
                    : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50',
              )}
            >
              <input
                type="radio"
                name={name}
                value={score}
                checked={checked}
                onChange={() => onChange(score)}
                className="sr-only"
                aria-label={`${score} — ${SCORE_LABELS[score]}`}
              />
              {score}
            </label>
          );
        })}
      </div>
      <div className="mt-1 flex justify-between text-[11px] text-slate-400" aria-hidden>
        <span>Needs improvement</span>
        <span>Outstanding</span>
      </div>
      {error && <p className="mt-1 text-sm text-rose-600">{error}</p>}
    </fieldset>
  );
}
