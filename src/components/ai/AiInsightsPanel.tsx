import {
  AlertTriangle,
  CalendarCheck,
  CircleCheck,
  Info,
  Lightbulb,
  RefreshCw,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { useMemo } from 'react';
import type { AiInsight } from '../../../shared/ai';
import { formatMonthShort } from '../../../shared/months';
import { computePerformanceStats, DIMENSIONS } from '../../../shared/scoring';
import { useAiHealth, useCachedInsight, useGenerateInsights } from '../../hooks/queries';
import { isInsightStale } from '../../lib/analytics';
import { errorMessage } from '../../services/errors';
import type { Review } from '../../types';
import { formatDateTime, pluralize } from '../../utils/format';
import { TrendBadge } from '../TrendBadge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Skeleton } from '../ui/Skeleton';
import { AiLabel } from './AiLabel';

interface AiInsightsPanelProps {
  employeeId: string;
  employeeName: string;
  reviews: Review[];
  audience: 'manager' | 'employee';
}

function Section({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-2.5 flex items-center gap-2 text-[13px] font-semibold tracking-wide text-slate-500 uppercase">
        <span className="[&>svg]:size-4">{icon}</span>
        {title}
      </h3>
      {children}
    </section>
  );
}

function InsightBody({ insight, reviews }: { insight: AiInsight; reviews: Review[] }) {
  const stats = useMemo(() => computePerformanceStats(reviews), [reviews]);
  return (
    <div className="space-y-7">
      <p className="text-[15px] leading-relaxed text-slate-800">{insight.summary}</p>

      <Section icon={<TrendingUp />} title="Score trends">
        <div className="flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[13px] text-slate-700">
            Overall <TrendBadge direction={stats.overall.direction} />
          </span>
          {DIMENSIONS.map(({ key, label }) => (
            <span
              key={key}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[13px] text-slate-700"
            >
              {label} <TrendBadge direction={stats.dimensions[key].direction} />
            </span>
          ))}
        </div>
        <p className="mt-3 text-sm leading-relaxed text-slate-700">{insight.trendCommentary}</p>
      </Section>

      <div className="grid gap-7 lg:grid-cols-2">
        <Section icon={<CircleCheck className="text-emerald-600" />} title="Key strengths">
          {insight.strengths.length ? (
            <ul className="space-y-3">
              {insight.strengths.map((s) => (
                <li key={s.title} className="rounded-lg border border-emerald-100 bg-emerald-50/50 p-3">
                  <p className="text-sm font-semibold text-slate-900">{s.title}</p>
                  <p className="mt-0.5 text-sm text-slate-600">{s.evidence}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">No clear strengths stand out in the review data yet.</p>
          )}
        </Section>
        <Section icon={<AlertTriangle className="text-amber-600" />} title="Areas to improve">
          {insight.improvementAreas.length ? (
            <ul className="space-y-3">
              {insight.improvementAreas.map((s) => (
                <li key={s.title} className="rounded-lg border border-amber-100 bg-amber-50/50 p-3">
                  <p className="text-sm font-semibold text-slate-900">{s.title}</p>
                  <p className="mt-0.5 text-sm text-slate-600">{s.evidence}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">The reviews don't point to a specific area needing improvement.</p>
          )}
        </Section>
      </div>

      <Section icon={<Lightbulb className="text-brand-600" />} title="Recommendations for next month">
        <ol className="space-y-2.5">
          {insight.recommendations.map((rec, i) => (
            <li key={rec.action} className="flex gap-3">
              <span className="tabular mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-brand-50 text-[11px] font-semibold text-brand-700 ring-1 ring-brand-200">
                {i + 1}
              </span>
              <div>
                <p className="text-sm font-medium text-slate-900">{rec.action}</p>
                <p className="text-sm text-slate-600">{rec.rationale}</p>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      <Section icon={<Target className="text-violet-600" />} title="Development plan">
        <div className="rounded-xl border border-violet-100 bg-violet-50/40 p-4">
          <p className="text-sm text-slate-700">
            <span className="font-semibold text-slate-900">Focus: </span>
            {insight.developmentPlan.focus}
          </p>
          <ul className="mt-3 divide-y divide-violet-100">
            {insight.developmentPlan.goals.map((g) => (
              <li key={g.goal} className="py-2.5 first:pt-0 last:pb-0">
                <p className="text-sm font-medium text-slate-900">{g.goal}</p>
                <p className="text-[13px] text-slate-600">
                  <span className="text-slate-500">Measured by:</span> {g.measure}
                </p>
              </li>
            ))}
          </ul>
          <p className="mt-3 flex items-start gap-2 border-t border-violet-100 pt-3 text-[13px] text-slate-600">
            <CalendarCheck className="mt-0.5 size-4 shrink-0 text-violet-500" aria-hidden />
            {insight.developmentPlan.checkIn}
          </p>
        </div>
      </Section>

      {insight.dataCaveats.length > 0 && (
        <div className="flex gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-[13px] text-slate-600">
          <Info className="mt-0.5 size-4 shrink-0 text-slate-400" aria-hidden />
          <ul className="space-y-0.5">
            {insight.dataCaveats.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function GeneratingState({ count }: { count: number }) {
  return (
    <div role="status" className="space-y-5">
      <p className="flex items-center gap-2 text-sm font-medium text-violet-700">
        <Sparkles className="size-4 animate-pulse" aria-hidden />
        Analysing {pluralize(count, 'review')} and manager comments…
      </p>
      <div className="space-y-2">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-11/12" />
        <Skeleton className="h-4 w-2/3" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-28 rounded-lg" />
        <Skeleton className="h-28 rounded-lg" />
      </div>
      <Skeleton className="h-24 rounded-lg" />
    </div>
  );
}

/**
 * AI Performance Insights: an evidence-based analysis of one employee's review
 * history. Generated on request, cached server-side, and flagged as out of date
 * when reviews change.
 */
export function AiInsightsPanel({ employeeId, employeeName, reviews, audience }: AiInsightsPanelProps) {
  const health = useAiHealth();
  const cached = useCachedInsight(employeeId);
  const generate = useGenerateInsights(employeeId);

  const aiConfigured = health.data?.ai.configured ?? true;
  const fresh = generate.data?.status === 'ok' && generate.data.insight ? generate.data : null;
  const display = fresh
    ? { insight: fresh.insight!, generatedAt: fresh.meta.generatedAt!, model: fresh.meta.model!, reviewCount: fresh.meta.reviewCount }
    : cached.data
      ? { insight: cached.data.insight, generatedAt: cached.data.generated_at, model: cached.data.model, reviewCount: cached.data.review_count }
      : null;
  const stale = !fresh && cached.data ? isInsightStale(cached.data, reviews) : false;

  const sortedMonths = reviews.map((r) => r.review_month).sort();
  const period = sortedMonths.length
    ? `${formatMonthShort(sortedMonths[0])} – ${formatMonthShort(sortedMonths[sortedMonths.length - 1])}`
    : null;
  const subject = audience === 'employee' ? 'your' : `${employeeName.split(' ')[0]}'s`;

  let body: React.ReactNode;
  if (reviews.length === 0) {
    body = (
      <div className="py-6 text-center">
        <p className="text-sm font-medium text-slate-900">No reviews to analyse yet</p>
        <p className="mt-1 text-sm text-slate-500">
          Insights become available after the first monthly review. The AI only works from real review data.
        </p>
      </div>
    );
  } else if (generate.isPending) {
    body = <GeneratingState count={reviews.length} />;
  } else if (cached.isPending) {
    body = <GeneratingState count={reviews.length} />;
  } else if (display) {
    body = <InsightBody insight={display.insight} reviews={reviews} />;
  } else {
    body = (
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-slate-900">Turn {subject} review history into a development plan</p>
          <p className="mt-1 text-sm text-slate-500">
            Analyses {pluralize(reviews.length, 'review')} ({period}): scores and manager comments only.
          </p>
        </div>
        <Button
          variant="ai"
          icon={<Sparkles className="size-4" />}
          onClick={() => generate.mutate(false)}
          disabled={!aiConfigured}
        >
          Generate insights
        </Button>
      </div>
    );
  }

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 bg-gradient-to-b from-violet-50/50 to-white px-5 py-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[15px] font-semibold text-slate-900">AI Performance Insights</h2>
            <AiLabel />
          </div>
          <p className="mt-0.5 text-sm text-slate-500">
            {display
              ? `Generated ${formatDateTime(display.generatedAt)} from ${pluralize(display.reviewCount, 'review')}`
              : 'Strengths, improvement areas and next steps based on actual review data'}
          </p>
        </div>
        {display && reviews.length > 0 && (
          <Button
            variant="secondary"
            size="sm"
            icon={<RefreshCw className="size-3.5" />}
            onClick={() => generate.mutate(true)}
            loading={generate.isPending}
            disabled={!aiConfigured}
          >
            {stale ? 'Update' : 'Regenerate'}
          </Button>
        )}
      </div>

      <div className="space-y-4 p-5">
        {!aiConfigured && (
          <p className="flex items-start gap-2 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
            <Info className="mt-0.5 size-4 shrink-0 text-slate-400" aria-hidden />
            AI features are currently unavailable. Everything else in Crystal People works as normal.
          </p>
        )}
        {stale && !generate.isPending && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900">
            <span className="flex items-center gap-2">
              <AlertTriangle className="size-4 shrink-0" aria-hidden />
              Reviews have changed since this analysis was generated.
            </span>
            <Button variant="secondary" size="sm" onClick={() => generate.mutate(false)} disabled={!aiConfigured}>
              Update insights
            </Button>
          </div>
        )}
        {generate.isError && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-900">
            <span className="flex items-center gap-2">
              <AlertTriangle className="size-4 shrink-0" aria-hidden />
              {errorMessage(generate.error)}
            </span>
            <Button variant="secondary" size="sm" icon={<RefreshCw className="size-3.5" />} onClick={() => generate.mutate(Boolean(display))}>
              Retry
            </Button>
          </div>
        )}
        {cached.isError && !display && (
          <p className="text-sm text-rose-700">{errorMessage(cached.error)}</p>
        )}
        {body}
      </div>

      {display && (
        <p className="border-t border-slate-100 bg-slate-50/60 px-5 py-3 text-xs text-slate-500">
          AI-generated by {display.model} from review scores and manager comments only. It may be imperfect; use it to
          guide a conversation, not to replace one.
        </p>
      )}
    </Card>
  );
}
