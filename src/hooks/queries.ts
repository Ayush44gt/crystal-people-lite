import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../lib/queryClient';
import { generateInsights, getAiHealth, getCachedInsight } from '../services/ai';
import { getEmployee, listEmployees } from '../services/employees';
import { createReview, deleteReview, getReview, listReviews, updateReview } from '../services/reviews';
import type { Review, ReviewInput } from '../types';

export function useEmployees() {
  return useQuery({ queryKey: queryKeys.employees, queryFn: listEmployees });
}

export function useEmployee(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.employee(id ?? ''),
    queryFn: () => getEmployee(id!),
    enabled: Boolean(id),
  });
}

export function useReviews(filters: { employeeId?: string } = {}, enabled = true) {
  return useQuery({ queryKey: queryKeys.reviews(filters), queryFn: () => listReviews(filters), enabled });
}

export function useReview(id: string | undefined) {
  return useQuery({ queryKey: queryKeys.review(id ?? ''), queryFn: () => getReview(id!), enabled: Boolean(id) });
}

function useInvalidateReviewData() {
  const client = useQueryClient();
  return (review: Pick<Review, 'id' | 'employee_id'>) => {
    client.invalidateQueries({ queryKey: ['reviews'] });
    client.invalidateQueries({ queryKey: queryKeys.review(review.id) });
    client.invalidateQueries({ queryKey: queryKeys.insight(review.employee_id) });
  };
}

export function useSaveReview(reviewId?: string) {
  const invalidate = useInvalidateReviewData();
  return useMutation({
    mutationFn: (input: ReviewInput) => (reviewId ? updateReview(reviewId, input) : createReview(input)),
    onSuccess: invalidate,
  });
}

export function useDeleteReview() {
  const invalidate = useInvalidateReviewData();
  return useMutation({
    mutationFn: async (review: Review) => {
      await deleteReview(review.id);
      return review;
    },
    onSuccess: invalidate,
  });
}

export function useAiHealth() {
  return useQuery({ queryKey: queryKeys.aiHealth, queryFn: getAiHealth, staleTime: 5 * 60_000, retry: 0 });
}

export function useCachedInsight(employeeId: string) {
  return useQuery({ queryKey: queryKeys.insight(employeeId), queryFn: () => getCachedInsight(employeeId) });
}

export function useGenerateInsights(employeeId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (refresh: boolean) => generateInsights(employeeId, refresh),
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.insight(employeeId) }),
  });
}
