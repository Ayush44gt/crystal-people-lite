import { ArrowRight, ClipboardList, Gauge, Sparkles, TrendingUp } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router';
import { formatMonthLong, formatMonthShort } from '../../../shared/months';
import { computePerformanceStats, monthsBetween } from '../../../shared/scoring';
import { TrendChart } from '../../components/charts/TrendChart';
import { DimensionBars } from '../../components/DimensionBars';
import { ScoreBadge } from '../../components/ScoreBadge';
import { StatCard } from '../../components/StatCard';
import { ChangeBadge, TrendBadge } from '../../components/TrendBadge';
import { Card, CardHeader } from '../../components/ui/Card';
import { PageHeader } from '../../components/ui/PageHeader';
import { PageSkeleton } from '../../components/ui/Skeleton';
import { EmptyState, ErrorState } from '../../components/ui/States';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useMyReviews } from '../../hooks/useMyReviews';
import { monthlyTrend } from '../../lib/analytics';
import { firstName, formatDate, formatScore, pluralize } from '../../utils/format';

export function MyOverviewPage() {
  useDocumentTitle('My performance');
  const { profile, employee, history, isPending, error, refetch } = useMyReviews();
  const stats = useMemo(() => computePerformanceStats(history), [history]);

  if (isPending) return <PageSkeleton />;
  if (error) return <ErrorState error={error} title="Couldn't load your reviews" onRetry={refetch} />;

  const name = firstName(profile.full_name);
  const latest = history[history.length - 1];
  const header = (
    <PageHeader
      title={`Hi ${name}`}
      description={
        employee.data
          ? `${employee.data.designation} · ${employee.data.department} · Your monthly reviews and feedback`
          : 'Your monthly reviews and feedback'
      }
    />
  );

  if (!latest) {
    return (
      <>
        {header}
        <Card>
          <EmptyState
            icon={<ClipboardList />}
            title="No reviews yet"
            description={
              employee.data
                ? `You joined on ${formatDate(employee.data.joined_on)}. Your first monthly review will appear here as soon as your manager submits it.`
                : 'Your first monthly review will appear here as soon as your manager submits it.'
            }
          />
        </Card>
      </>
    );
  }

  const months = monthsBetween(history[0].review_month, latest.review_month).slice(-12);
  const trend = monthlyTrend(history, months);

  return (
    <>
      {header}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard
          label="Latest overall score"
          value={
            <>
              {formatScore(latest.overall_score)}
              <span className="text-base font-normal text-slate-400"> / 5</span>
            </>
          }
          icon={<Gauge />}
          footer={
            <>
              {formatMonthShort(latest.review_month)}
              {stats.latestChange && <ChangeBadge delta={stats.latestChange.overall} />}
            </>
          }
        />
        <StatCard label="Average score" value={formatScore(stats.overall.average)} icon={<Gauge />} footer={`Across ${pluralize(history.length, 'review')}`} />
        <StatCard label="Reviews received" value={history.length} icon={<ClipboardList />} footer={`Since ${formatMonthShort(history[0].review_month)}`} />
        <StatCard
          label="Overall trend"
          value={<TrendBadge direction={stats.overall.direction} className="text-sm" />}
          icon={<TrendingUp />}
          footer={stats.reviewCount > 1 ? 'Fitted across all your reviews' : 'Needs at least 2 reviews'}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Your score history" description="Overall and per-dimension scores by month" />
          <div className="px-3 pt-4 pb-3 sm:px-5">
            <TrendChart
              data={trend}
              summary={`Your overall score by month: ${history
                .map((r) => `${formatMonthShort(r.review_month)} ${r.overall_score.toFixed(2)}`)
                .join(', ')}.`}
            />
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Latest review"
            description={formatMonthLong(latest.review_month)}
            action={<ScoreBadge score={latest.overall_score} size="md" />}
          />
          <div className="space-y-4 p-5">
            <DimensionBars scores={latest} deltas={stats.latestChange?.dimensions} />
            <figure className="rounded-lg bg-slate-50 p-3">
              <blockquote className="text-sm leading-relaxed text-slate-700">{latest.manager_comment}</blockquote>
              <figcaption className="mt-2 text-xs text-slate-500">Manager feedback · {formatDate(latest.created_at)}</figcaption>
            </figure>
            <Link to="/me/timeline" className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:text-brand-800">
              See all reviews <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </Card>
      </div>

      <Link
        to="/me/insights"
        className="group mt-6 flex items-center gap-4 rounded-xl border border-violet-200 bg-violet-50/50 p-5 transition-colors hover:bg-violet-50"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-white text-violet-600 ring-1 ring-violet-200">
          <Sparkles className="size-5" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-slate-900">AI Performance Insights</span>
          <span className="block text-sm text-slate-600">
            Your strengths, areas to improve and a development plan, drawn from your {pluralize(history.length, 'review')}.
          </span>
        </span>
        <ArrowRight className="size-5 shrink-0 text-violet-400 transition-transform group-hover:translate-x-0.5" aria-hidden />
      </Link>
    </>
  );
}
