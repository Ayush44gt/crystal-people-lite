import { CheckCircle2, ClipboardCheck, Clock, Gauge, PenSquare, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { addMonths, currentMonthKey, formatMonthLong, formatMonthShort } from '../../../shared/months';
import { TrendChart } from '../../components/charts/TrendChart';
import { MonthSelect } from '../../components/MonthSelect';
import { StatCard } from '../../components/StatCard';
import { TeamTable } from '../../components/TeamTable';
import { ChangeBadge } from '../../components/TrendBadge';
import { Avatar } from '../../components/ui/Avatar';
import { ButtonLink } from '../../components/ui/Button';
import { Card, CardHeader } from '../../components/ui/Card';
import { PageHeader } from '../../components/ui/PageHeader';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import { PageSkeleton } from '../../components/ui/Skeleton';
import { EmptyState, ErrorState } from '../../components/ui/States';
import { useEmployees, useReviews } from '../../hooks/queries';
import { useProfile } from '../../hooks/useAuth';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { buildTeamSummaries, monthlyTrend, teamMonthStats } from '../../lib/analytics';
import { firstName, formatScore } from '../../utils/format';

type Filter = 'all' | 'pending' | 'attention';

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function ManagerDashboardPage() {
  useDocumentTitle('Dashboard');
  const profile = useProfile();
  const [month, setMonth] = useState(currentMonthKey());
  const [filter, setFilter] = useState<Filter>('all');
  const employees = useEmployees();
  const reviews = useReviews();

  const data = useMemo(() => {
    if (!employees.data || !reviews.data) return null;
    const previousMonth = addMonths(month, -1);
    const summaries = buildTeamSummaries(employees.data, reviews.data, month);
    return {
      summaries,
      stats: teamMonthStats(employees.data, reviews.data, month, previousMonth),
      trend: monthlyTrend(reviews.data, Array.from({ length: 6 }, (_, i) => addMonths(month, i - 5))),
      pending: summaries.filter((s) => s.status === 'pending'),
      departments: new Set(employees.data.map((e) => e.department)).size,
    };
  }, [employees.data, reviews.data, month]);

  if (employees.isPending || reviews.isPending) return <PageSkeleton />;
  if (employees.isError || reviews.isError || !data) {
    return (
      <ErrorState
        error={employees.error ?? reviews.error}
        title="Couldn't load the dashboard"
        onRetry={() => {
          employees.refetch();
          reviews.refetch();
        }}
      />
    );
  }

  const { stats, summaries, trend, pending } = data;
  const monthLabel = formatMonthLong(month);
  const needsAttention = summaries.filter(
    (s) => s.latestReview && (s.latestReview.overall_score < 3 || (s.latestDelta !== null && s.latestDelta <= -0.3)),
  );
  const rows = filter === 'pending' ? pending : filter === 'attention' ? needsAttention : summaries;
  const avgDelta = stats.averageScore !== null && stats.previousAverage !== null ? stats.averageScore - stats.previousAverage : null;
  const trendSummary = `Team average overall score by month: ${trend
    .map((p) => `${formatMonthShort(p.month)} ${p.overall === null ? 'no reviews' : p.overall.toFixed(2)}`)
    .join(', ')}.`;

  return (
    <>
      <PageHeader
        title={`${greeting()}, ${firstName(profile.full_name)}`}
        description={`Review cycle for ${monthLabel} · ${stats.completed} of ${stats.eligible} reviews done`}
        actions={
          <>
            <MonthSelect id="dashboard-month" label="Review month" value={month} onChange={setMonth} className="w-44" />
            <ButtonLink to={`/manager/reviews/new?month=${month}`} icon={<PenSquare className="size-4" />}>
              New review
            </ButtonLink>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard
          label="Total employees"
          value={stats.totalEmployees}
          icon={<Users />}
          footer={<>{data.departments} departments</>}
        />
        <StatCard
          label="Reviews completed"
          value={
            <>
              {stats.completed}
              <span className="text-base font-normal text-slate-400"> / {stats.eligible}</span>
            </>
          }
          icon={<ClipboardCheck />}
          footer={
            <div className="w-full">
              <div
                className="h-1.5 overflow-hidden rounded-full bg-slate-100"
                role="progressbar"
                aria-valuenow={Math.round(stats.completionRate * 100)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Review completion"
              >
                <div className="h-full rounded-full bg-emerald-500" style={{ width: `${stats.completionRate * 100}%` }} />
              </div>
              <p className="mt-1.5">{Math.round(stats.completionRate * 100)}% of {formatMonthShort(month)} cycle</p>
            </div>
          }
        />
        <StatCard
          label="Pending reviews"
          value={stats.pending}
          icon={<Clock />}
          footer={stats.pending === 0 ? 'All caught up' : `Still to review for ${formatMonthShort(month)}`}
        />
        <StatCard
          label="Average team score"
          value={
            <>
              {formatScore(stats.averageScore)}
              <span className="text-base font-normal text-slate-400"> / 5</span>
            </>
          }
          icon={<Gauge />}
          footer={
            avgDelta !== null ? (
              <>
                <ChangeBadge delta={avgDelta} compact /> vs {formatMonthShort(addMonths(month, -1))}
              </>
            ) : stats.averageScore === null ? (
              'No reviews yet this month'
            ) : (
              'No previous month to compare'
            )
          }
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Team performance trend" description="Average scores across all reviews, last 6 months" />
          <div className="px-3 pt-4 pb-3 sm:px-5">
            <TrendChart data={trend} summary={trendSummary} />
          </div>
        </Card>

        <Card className="flex flex-col">
          <CardHeader
            title="Pending reviews"
            description={`${pending.length} left for ${formatMonthShort(month)}`}
          />
          {pending.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 className="text-emerald-600" />}
              title="All reviews submitted"
              description={`Every eligible team member has a ${monthLabel} review.`}
            />
          ) : (
            <ul className="max-h-[22rem] flex-1 divide-y divide-slate-100 overflow-y-auto">
              {pending.map(({ employee }) => (
                <li key={employee.id} className="flex items-center gap-3 px-5 py-2.5">
                  <Avatar name={employee.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">{employee.name}</p>
                    <p className="truncate text-xs text-slate-500">{employee.designation}</p>
                  </div>
                  <ButtonLink
                    to={`/manager/reviews/new?employee=${employee.id}&month=${month}`}
                    size="sm"
                    variant="secondary"
                    aria-label={`Review ${employee.name}`}
                  >
                    Review
                  </ButtonLink>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader
          title="Employee performance overview"
          description={`Status for ${monthLabel} and each person's most recent score`}
          action={
            <SegmentedControl<Filter>
              label="Filter employees"
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'all', label: `All ${summaries.length}` },
                { value: 'pending', label: `Pending ${pending.length}` },
                { value: 'attention', label: `Needs attention ${needsAttention.length}` },
              ]}
            />
          }
        />
        {rows.length === 0 ? (
          <EmptyState
            icon={<CheckCircle2 />}
            title={filter === 'pending' ? 'Nothing pending' : 'No one needs attention'}
            description={
              filter === 'attention'
                ? 'No one scored below 3.0 or dropped noticeably in their latest review.'
                : 'Every eligible team member has been reviewed for this month.'
            }
          />
        ) : (
          <TeamTable rows={rows} month={month} />
        )}
        {filter === 'attention' && rows.length > 0 && (
          <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
            Shows anyone whose latest overall score is below 3.0 or fell by 0.3 or more since their previous review.
          </p>
        )}
      </Card>
    </>
  );
}
