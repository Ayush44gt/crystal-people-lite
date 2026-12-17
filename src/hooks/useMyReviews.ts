import { useMemo } from 'react';
import { sortByMonth } from '../../shared/scoring';
import { useEmployee, useReviews } from './queries';
import { useProfile } from './useAuth';

/** The signed-in employee's own record and reviews (RLS guarantees nobody else's are returned). */
export function useMyReviews() {
  const profile = useProfile();
  const employeeId = profile.employee_id ?? undefined;
  const employee = useEmployee(employeeId);
  const reviews = useReviews({ employeeId }, Boolean(employeeId));
  const history = useMemo(() => sortByMonth(reviews.data ?? []), [reviews.data]);

  return {
    profile,
    employee,
    reviews,
    history,
    isPending: employee.isPending || reviews.isPending,
    error: employee.error ?? reviews.error,
    refetch: () => {
      employee.refetch();
      reviews.refetch();
    },
  };
}
