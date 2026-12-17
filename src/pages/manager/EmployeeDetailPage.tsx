import { ArrowLeft, CalendarDays, ClipboardList, Gauge, Pencil, PenSquare, Trash2, TrendingUp, UserX } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { currentMonthKey, formatMonthLong, formatMonthShort } from '../../../shared/months';
import { computePerformanceStats, monthsBetween, sortByMonth } from '../../../shared/scoring';
import { AiInsightsPanel } from '../../components/ai/AiInsightsPanel';
import { TrendChart } from '../../components/charts/TrendChart';
import { DimensionBars } from '../../components/DimensionBars';
import { ReviewTimeline } from '../../components/ReviewTimeline';
import { StatCard } from '../../components/StatCard';
import { ChangeBadge, TrendBadge } from '../../components/TrendBadge';
import { Avatar } from '../../components/ui/Avatar';
import { Button, ButtonLink } from '../../components/ui/Button';
import { Card, CardHeader } from '../../components/ui/Card';
import { ConfirmDialog } from '../../components/ui/Modal';
import { PageSkeleton } from '../../components/ui/Skeleton';
import { EmptyState, ErrorState } from '../../components/ui/States';
import { useDeleteReview, useEmployee, useReviews } from '../../hooks/queries';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useToast } from '../../hooks/useToast';
import { monthlyTrend } from '../../lib/analytics';
import { errorMessage } from '../../services/errors';
import type { Review } from '../../types';
import { firstName, formatDate, formatScore, pluralize } from '../../utils/format';

export function EmployeeDetailPage() {
  const { employeeId } = useParams();
  const employee = useEmployee(employeeId);
  const reviews = useReviews({ employeeId }, Boolean(employeeId));
  const deleteReview = useDeleteReview();
  const { notify } = useToast();
  const [toDelete, setToDelete] = useState<Review | null>(null);
  useDocumentTitle(employee.data?.name ?? 'Employee');

  const history = useMemo(() => sortByMonth(reviews.data ?? []), [reviews.data]);
  const stats = useMemo(() => computePerformanceStats(history), [history]);

  if (employee.isPending || reviews.isPending) return <PageSkeleton />;
  if (employee.isError || reviews.isError) {
    return (
      <ErrorState
        error={employee.error ?? reviews.error}
        onRetry={() => {
          employee.refetch();
          reviews.refetch();
        }}
      />
    );
  }
  if (!employee.data) {
    return (
      <EmptyState
        icon={<UserX />}
        title="Employee not found"
        description="They may have been removed from the team."
        action={<ButtonLink to="/manager/team" variant="secondary">Back to team</ButtonLink>}
      />
    );
  }

  const person = employee.data;
  const month = currentMonthKey();
  const thisMonthReview = history.find((r) => r.review_month === month);
  const latest = history[history.length - 1];
  const chartMonths = history.length ? monthsBetween(history[0].review_month, latest.review_month).slice(-12) : [];
  const trend = monthlyTrend(history, chartMonths);

  async function confirmDelete() {
    if (!toDelete) return;
    try {
      await deleteReview.mutateAsync(toDelete);
      notify({ tone: 'success', title: 'Review deleted', description: `${formatMonthLong(toDelete.review_month)} review for ${person.name} was removed.` });
      setToDelete(null);
    } catch (error) {
      notify({ tone: 'error', title: "Couldn't delete review", description: errorMessage(error) });
    }
  }

  return (
    <>
      <Link to="/manager/team" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900">
        <ArrowLeft className="size-4" aria-hidden /> Team
      </Link>

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Avatar name={person.name} size="lg" />
          <div className="min-w-0">
            <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">{person.name}</h1>
            <p className="text-sm text-slate-500">
              {person.designation} · {person.department}
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-400">
              <CalendarDays className="size-3.5" aria-hidden /> Joined {formatDate(person.joined_on)}
            </p>
          </div>
        </div>
        {thisMonthReview ? (
          <ButtonLink to={`/manager/reviews/${thisMonthReview.id}/edit`} variant="secondary" icon={<Pencil className="size-4" />}>
            Edit {formatMonthShort(month)} review
          </ButtonLink>
        ) : (
          <ButtonLink to={`/manager/reviews/new?employee=${person.id}&month=${month}`} icon={<PenSquare className="size-4" />}>
            Review {formatMonthShort(month)}
          </ButtonLink>
        )}
      </div>

      {history.length === 0 ? (
        <Card>
          <EmptyState
            icon={<ClipboardList />}
            title={`No reviews for ${firstName(person.name)} yet`}
            description="Submit the first monthly review to start building their performance history."
            action={
              <ButtonLink to={`/manager/reviews/new?employee=${person.id}&month=${month}`} icon={<PenSquare className="size-4" />}>
                Write first review
              </ButtonLink>
            }
          />
        </Card>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <StatCard
              label="Latest overall"
              value={formatScore(latest.overall_score)}
              icon={<Gauge />}
              footer={
                <>
                  {formatMonthShort(latest.review_month)}
                  {stats.latestChange && <ChangeBadge delta={stats.latestChange.overall} compact />}
                </>
              }
            />
            <StatCard label="Average score" value={formatScore(stats.overall.average)} icon={<Gauge />} footer="Across all reviews" />
            <StatCard
              label="Reviews"
              value={history.length}
              icon={<ClipboardList />}
              footer={`Since ${formatMonthShort(history[0].review_month)}`}
            />
            <StatCard
              label="Overall trend"
              value={<TrendBadge direction={stats.overall.direction} className="text-sm" />}
              icon={<TrendingUp />}
              footer={stats.reviewCount > 1 ? `Across ${pluralize(stats.reviewCount, 'review')}` : 'Needs 2+ reviews'}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader title="Score history" description="Overall and per-dimension scores by month" />
              <div className="px-3 pt-4 pb-3 sm:px-5">
                <TrendChart
                  data={trend}
                  summary={`${person.name}'s overall score by month: ${history
                    .map((r) => `${formatMonthShort(r.review_month)} ${r.overall_score.toFixed(2)}`)
                    .join(', ')}.`}
                />
              </div>
            </Card>
            <Card>
              <CardHeader title="Latest review" description={formatMonthLong(latest.review_month)} />
              <div className="space-y-4 p-5">
                <DimensionBars scores={latest} deltas={stats.latestChange?.dimensions} />
                <p className="rounded-lg bg-slate-50 p-3 text-sm leading-relaxed text-slate-700">{latest.manager_comment}</p>
              </div>
            </Card>
          </div>

          <AiInsightsPanel employeeId={person.id} employeeName={person.name} reviews={history} audience="manager" />

          <section aria-labelledby="history-heading">
            <h2 id="history-heading" className="mb-3 text-[15px] font-semibold text-slate-900">
              Review history
            </h2>
            <ReviewTimeline
              reviews={history}
              order="newest"
              renderActions={(review) => (
                <div className="flex items-center">
                  <ButtonLink
                    to={`/manager/reviews/${review.id}/edit`}
                    variant="ghost"
                    size="sm"
                    aria-label={`Edit ${formatMonthLong(review.review_month)} review`}
                    className="px-2"
                  >
                    <Pencil className="size-3.5" />
                  </ButtonLink>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Delete ${formatMonthLong(review.review_month)} review`}
                    className="px-2 hover:text-rose-600"
                    onClick={() => setToDelete(review)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              )}
            />
          </section>
        </div>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        title="Delete this review?"
        description={
          toDelete && (
            <>
              The {formatMonthLong(toDelete.review_month)} review for {person.name} (overall{' '}
              {formatScore(toDelete.overall_score)}) will be permanently removed and disappear from their timeline. This
              can't be undone.
            </>
          )
        }
        confirmLabel="Delete review"
        loading={deleteReview.isPending}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  );
}
