import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export const queryKeys = {
  employees: ['employees'] as const,
  employee: (id: string) => ['employees', id] as const,
  reviews: (filters: { employeeId?: string } = {}) => ['reviews', filters] as const,
  review: (id: string) => ['review', id] as const,
  insight: (employeeId: string) => ['insight', employeeId] as const,
  aiHealth: ['ai-health'] as const,
};
