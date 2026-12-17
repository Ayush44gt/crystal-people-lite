import { ClipboardList, Pencil, PenSquare, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { formatMonthLong, formatMonthShort } from '../../../shared/months';
import { MonthSelect } from '../../components/MonthSelect';
import { ScoreBadge } from '../../components/ScoreBadge';
import { ChangeBadge } from '../../components/TrendBadge';
import { Avatar } from '../../components/ui/Avatar';
import { Button, ButtonLink } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Field';
import { ConfirmDialog } from '../../components/ui/Modal';
import { PageHeader } from '../../components/ui/PageHeader';
import { PageSkeleton } from '../../components/ui/Skeleton';
import { EmptyState, ErrorState } from '../../components/ui/States';
import { useDeleteReview, useEmployees, useReviews } from '../../hooks/queries';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useToast } from '../../hooks/useToast';
import { deltasByReview } from '../../lib/analytics';
import { errorMessage } from '../../services/errors';
import type { Review } from '../../types';
import { formatDate, formatScore, pluralize } from '../../utils/format';

const PAGE_SIZE = 25;

export function ReviewsPage() {
  useDocumentTitle('Reviews');
  const employees = useEmployees();
  const reviews = useReviews();
  const deleteReview = useDeleteReview();
  const { notify } = useToast();
  const [month, setMonth] = useState('');
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [toDelete, setToDelete] = useState<Review | null>(null);

  const employeeById = useMemo(() => new Map((employees.data ?? []).map((e) => [e.id, e])), [employees.data]);
  const deltas = useMemo(() => deltasByReview(reviews.data ?? []), [reviews.data]);

  if (employees.isPending || reviews.isPending) return <PageSkeleton stats={0} />;
  if (employees.isError || reviews.isError) {
    return (
      <ErrorState
        error={employees.error ?? reviews.error}
        title="Couldn't load reviews"
        onRetry={() => {
          employees.refetch();
          reviews.refetch();
        }}
      />
    );
  }

  const needle = query.trim().toLowerCase();
  const filtered = reviews.data.filter((review) => {
    const employee = employeeById.get(review.employee_id);
    return (!month || review.review_month === month) && (!needle || employee?.name.toLowerCase().includes(needle));
  });
  const visible = filtered.slice(0, limit);
  const deleteName = toDelete ? employeeById.get(toDelete.employee_id)?.name : '';

  async function confirmDelete() {
    if (!toDelete) return;
    try {
      await deleteReview.mutateAsync(toDelete);
      notify({ tone: 'success', title: 'Review deleted', description: `${formatMonthLong(toDelete.review_month)} review for ${deleteName} was removed.` });
      setToDelete(null);
    } catch (error) {
      notify({ tone: 'error', title: "Couldn't delete review", description: errorMessage(error) });
    }
  }

  const actions = (review: Review) => {
    const name = employeeById.get(review.employee_id)?.name ?? 'employee';
    const label = `${formatMonthLong(review.review_month)} review for ${name}`;
    return (
      <div className="flex items-center justify-end">
        <ButtonLink to={`/manager/reviews/${review.id}/edit`} variant="ghost" size="sm" className="px-2" aria-label={`Edit ${label}`}>
          <Pencil className="size-3.5" />
        </ButtonLink>
        <Button variant="ghost" size="sm" className="px-2 hover:text-rose-600" aria-label={`Delete ${label}`} onClick={() => setToDelete(review)}>
          <Trash2 className="size-3.5" />
        </Button>
      </div>
    );
  };

  return (
    <>
      <PageHeader
        title="Reviews"
        description={`${pluralize(reviews.data.length, 'review')} submitted for your team`}
        actions={
          <ButtonLink to="/manager/reviews/new" icon={<PenSquare className="size-4" />}>
            New review
          </ButtonLink>
        }
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
            <Input
              type="search"
              placeholder="Search by employee"
              aria-label="Search reviews by employee"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setLimit(PAGE_SIZE);
              }}
              className="pl-9"
            />
          </div>
          <MonthSelect
            id="reviews-month"
            label="Filter by month"
            value={month}
            onChange={(m) => {
              setMonth(m);
              setLimit(PAGE_SIZE);
            }}
            includeAll
            count={18}
            className="sm:w-52"
          />
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={<ClipboardList />}
            title="No reviews found"
            description={month ? `No reviews match for ${formatMonthLong(month)}.` : 'No reviews match your search.'}
          />
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th scope="col" className="py-2.5 pr-3 pl-5 font-medium">Employee</th>
                    <th scope="col" className="px-3 py-2.5 font-medium">Month</th>
                    <th scope="col" className="px-3 py-2.5 text-center font-medium" title="Output Quality · Attendance · Teamwork">
                      Q · A · T
                    </th>
                    <th scope="col" className="px-3 py-2.5 font-medium">Overall</th>
                    <th scope="col" className="hidden px-3 py-2.5 font-medium xl:table-cell">Comment</th>
                    <th scope="col" className="px-3 py-2.5 font-medium">Submitted</th>
                    <th scope="col" className="py-2.5 pr-5 pl-3"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visible.map((review) => {
                    const employee = employeeById.get(review.employee_id);
                    return (
                      <tr key={review.id} className="hover:bg-slate-50/70">
                        <td className="py-3 pr-3 pl-5">
                          <Link to={`/manager/team/${review.employee_id}`} className="flex items-center gap-2.5 font-medium text-slate-900 hover:text-brand-700">
                            <Avatar name={employee?.name ?? '?'} size="sm" />
                            <span className="truncate">{employee?.name ?? 'Unknown'}</span>
                          </Link>
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap text-slate-700">{formatMonthShort(review.review_month)}</td>
                        <td className="tabular px-3 py-3 text-center whitespace-nowrap text-slate-700">
                          <span title="Output Quality">{review.output_quality}</span>
                          <span className="px-1 text-slate-300">·</span>
                          <span title="Attendance">{review.attendance}</span>
                          <span className="px-1 text-slate-300">·</span>
                          <span title="Teamwork">{review.teamwork}</span>
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-2">
                            <ScoreBadge score={review.overall_score} />
                            <ChangeBadge delta={deltas.get(review.id)} compact />
                          </div>
                        </td>
                        <td className="hidden max-w-xs px-3 py-3 xl:table-cell">
                          <p className="truncate text-slate-600" title={review.manager_comment}>
                            {review.manager_comment}
                          </p>
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap text-slate-500">{formatDate(review.created_at)}</td>
                        <td className="py-3 pr-5 pl-3">{actions(review)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-slate-100 md:hidden">
              {visible.map((review) => {
                const employee = employeeById.get(review.employee_id);
                return (
                  <li key={review.id} className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar name={employee?.name ?? '?'} size="sm" />
                      <div className="min-w-0 flex-1">
                        <Link to={`/manager/team/${review.employee_id}`} className="block truncate text-sm font-medium text-slate-900">
                          {employee?.name}
                        </Link>
                        <p className="text-xs text-slate-500">
                          {formatMonthShort(review.review_month)} · Q{review.output_quality} A{review.attendance} T{review.teamwork}
                        </p>
                      </div>
                      <ScoreBadge score={review.overall_score} />
                      {actions(review)}
                    </div>
                    <p className="mt-2 line-clamp-2 text-[13px] text-slate-600">{review.manager_comment}</p>
                  </li>
                );
              })}
            </ul>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
              <span>
                Showing {visible.length} of {pluralize(filtered.length, 'review')}
              </span>
              {visible.length < filtered.length && (
                <Button variant="secondary" size="sm" onClick={() => setLimit((l) => l + PAGE_SIZE)}>
                  Show more
                </Button>
              )}
            </div>
          </>
        )}
      </Card>

      <ConfirmDialog
        open={toDelete !== null}
        title="Delete this review?"
        description={
          toDelete && (
            <>
              The {formatMonthLong(toDelete.review_month)} review for {deleteName} (overall {formatScore(toDelete.overall_score)}) will be
              permanently removed. This can't be undone.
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
