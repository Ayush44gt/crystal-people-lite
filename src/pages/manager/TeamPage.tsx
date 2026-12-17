import { Search, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { currentMonthKey, formatMonthLong } from '../../../shared/months';
import { TeamTable } from '../../components/TeamTable';
import { Card } from '../../components/ui/Card';
import { Input, Select } from '../../components/ui/Field';
import { PageHeader } from '../../components/ui/PageHeader';
import { PageSkeleton } from '../../components/ui/Skeleton';
import { EmptyState, ErrorState } from '../../components/ui/States';
import { useEmployees, useReviews } from '../../hooks/queries';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { buildTeamSummaries } from '../../lib/analytics';
import { pluralize } from '../../utils/format';

export function TeamPage() {
  useDocumentTitle('Team');
  const employees = useEmployees();
  const reviews = useReviews();
  const [query, setQuery] = useState('');
  const [department, setDepartment] = useState('');
  const month = currentMonthKey();

  const summaries = useMemo(
    () => (employees.data && reviews.data ? buildTeamSummaries(employees.data, reviews.data, month) : []),
    [employees.data, reviews.data, month],
  );
  const departments = useMemo(
    () => [...new Set((employees.data ?? []).map((e) => e.department))].sort(),
    [employees.data],
  );

  if (employees.isPending || reviews.isPending) return <PageSkeleton stats={0} />;
  if (employees.isError || reviews.isError) {
    return (
      <ErrorState
        error={employees.error ?? reviews.error}
        title="Couldn't load the team"
        onRetry={() => {
          employees.refetch();
          reviews.refetch();
        }}
      />
    );
  }

  const needle = query.trim().toLowerCase();
  const rows = summaries.filter(
    ({ employee }) =>
      (!department || employee.department === department) &&
      (!needle ||
        employee.name.toLowerCase().includes(needle) ||
        employee.designation.toLowerCase().includes(needle)),
  );

  return (
    <>
      <PageHeader
        title="Team"
        description={`${pluralize(summaries.length, 'person', 'people')} across ${pluralize(departments.length, 'department')} · status shown for ${formatMonthLong(month)}`}
      />
      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
            <Input
              type="search"
              placeholder="Search by name or role"
              aria-label="Search team"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select
            aria-label="Filter by department"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            className="sm:w-56"
          >
            <option value="">All departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </Select>
        </div>
        {rows.length === 0 ? (
          <EmptyState
            icon={<Users />}
            title="No matching team members"
            description="Try a different name, role or department."
          />
        ) : (
          <TeamTable rows={rows} month={month} />
        )}
      </Card>
    </>
  );
}
