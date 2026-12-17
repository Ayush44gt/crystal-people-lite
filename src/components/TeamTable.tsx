import { ChevronRight, PenSquare } from 'lucide-react';
import { Link } from 'react-router';
import { formatMonthShort } from '../../shared/months';
import type { TeamMemberSummary } from '../types';
import { ReviewStatusBadge } from './ReviewStatusBadge';
import { ScoreBadge } from './ScoreBadge';
import { ChangeBadge } from './TrendBadge';
import { Avatar } from './ui/Avatar';
import { ButtonLink } from './ui/Button';

interface TeamTableProps {
  rows: TeamMemberSummary[];
  month: string;
}

function reviewLink(row: TeamMemberSummary, month: string): string {
  return row.monthReview
    ? `/manager/reviews/${row.monthReview.id}/edit`
    : `/manager/reviews/new?employee=${row.employee.id}&month=${month}`;
}

/** Last six overall scores as tiny bars. */
function MiniHistory({ row }: { row: TeamMemberSummary }) {
  const recent = row.history.slice(-6);
  if (recent.length === 0) return <span className="text-xs text-slate-400">No reviews</span>;
  return (
    <div className="flex h-6 items-end gap-0.5" aria-label={`Last ${recent.length} overall scores: ${recent.map((r) => r.overall_score.toFixed(1)).join(', ')}`}>
      {recent.map((r) => (
        <span
          key={r.id}
          title={`${formatMonthShort(r.review_month)}: ${r.overall_score.toFixed(2)}`}
          className="w-1.5 rounded-sm bg-brand-300"
          style={{ height: `${(r.overall_score / 5) * 100}%` }}
        />
      ))}
    </div>
  );
}

export function TeamTable({ rows, month }: TeamTableProps) {
  const monthLabel = formatMonthShort(month);
  return (
    <>
      {/* Desktop / tablet */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
              <th scope="col" className="py-2.5 pr-3 pl-5 font-medium">Employee</th>
              <th scope="col" className="px-3 py-2.5 font-medium">{monthLabel} review</th>
              <th scope="col" className="px-3 py-2.5 font-medium">Latest score</th>
              <th scope="col" className="px-3 py-2.5 font-medium">Change</th>
              <th scope="col" className="hidden px-3 py-2.5 font-medium lg:table-cell">History</th>
              <th scope="col" className="py-2.5 pr-5 pl-3 text-right font-medium">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => (
              <tr key={row.employee.id} className="group hover:bg-slate-50/70">
                <td className="py-3 pr-3 pl-5">
                  <Link to={`/manager/team/${row.employee.id}`} className="flex items-center gap-3 focus-visible:outline-none">
                    <Avatar name={row.employee.name} size="sm" />
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-slate-900 group-hover:text-brand-700">{row.employee.name}</span>
                      <span className="block truncate text-xs text-slate-500">
                        {row.employee.designation} · {row.employee.department}
                      </span>
                    </span>
                  </Link>
                </td>
                <td className="px-3 py-3">
                  <ReviewStatusBadge status={row.status} />
                </td>
                <td className="px-3 py-3">
                  <div className="flex items-center gap-2">
                    <ScoreBadge score={row.latestReview?.overall_score} />
                    {row.latestReview && (
                      <span className="text-xs text-slate-400">{formatMonthShort(row.latestReview.review_month)}</span>
                    )}
                  </div>
                </td>
                <td className="px-3 py-3">
                  {row.latestReview ? <ChangeBadge delta={row.latestDelta} /> : <span className="text-xs text-slate-400">—</span>}
                </td>
                <td className="hidden px-3 py-3 lg:table-cell">
                  <MiniHistory row={row} />
                </td>
                <td className="py-3 pr-5 pl-3 text-right">
                  {row.status === 'pending' ? (
                    <ButtonLink to={reviewLink(row, month)} size="sm" variant="secondary" icon={<PenSquare className="size-3.5" />}>
                      Review
                    </ButtonLink>
                  ) : (
                    <Link
                      to={`/manager/team/${row.employee.id}`}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[13px] font-medium text-slate-500 hover:text-brand-700"
                    >
                      View <ChevronRight className="size-3.5" aria-hidden />
                    </Link>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile */}
      <ul className="divide-y divide-slate-100 md:hidden">
        {rows.map((row) => (
          <li key={row.employee.id} className="flex items-center gap-3 px-4 py-3">
            <Link to={`/manager/team/${row.employee.id}`} className="flex min-w-0 flex-1 items-center gap-3">
              <Avatar name={row.employee.name} size="sm" />
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-slate-900">{row.employee.name}</span>
                <span className="mt-1 flex flex-wrap items-center gap-1.5">
                  <ReviewStatusBadge status={row.status} />
                  {row.latestReview && <ChangeBadge delta={row.latestDelta} compact />}
                </span>
              </span>
            </Link>
            <div className="flex shrink-0 items-center gap-2">
              <ScoreBadge score={row.latestReview?.overall_score} />
              {row.status === 'pending' && (
                <ButtonLink to={reviewLink(row, month)} size="sm" variant="secondary" aria-label={`Review ${row.employee.name}`}>
                  <PenSquare className="size-3.5" />
                </ButtonLink>
              )}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
