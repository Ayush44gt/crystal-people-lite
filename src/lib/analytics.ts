// Pure business logic for dashboards. No React, no I/O — easy to test and reuse.

import { monthEnd } from '../../shared/months';
import { DIMENSIONS, round2, sortByMonth, type DimensionKey } from '../../shared/scoring';
import type { CachedInsight, Employee, Review, TeamMemberSummary } from '../types';

/** Employees are expected to have a review for every month they were employed in. */
export function isEligibleForMonth(employee: Employee, month: string): boolean {
  return employee.joined_on <= monthEnd(month);
}

function groupByEmployee(reviews: Review[]): Map<string, Review[]> {
  const map = new Map<string, Review[]>();
  for (const review of reviews) {
    const list = map.get(review.employee_id) ?? [];
    list.push(review);
    map.set(review.employee_id, list);
  }
  return map;
}

export function buildTeamSummaries(employees: Employee[], reviews: Review[], month: string): TeamMemberSummary[] {
  const byEmployee = groupByEmployee(reviews);
  return employees.map((employee) => {
    // History up to and including the selected month, oldest first.
    const history = sortByMonth((byEmployee.get(employee.id) ?? []).filter((r) => r.review_month <= month));
    const monthReview = history.find((r) => r.review_month === month) ?? null;
    const latestReview = history[history.length - 1] ?? null;
    const previousReview = history[history.length - 2] ?? null;
    return {
      employee,
      reviewCount: history.length,
      monthReview,
      status: monthReview ? 'reviewed' : isEligibleForMonth(employee, month) ? 'pending' : 'not_eligible',
      latestReview,
      previousReview,
      latestDelta: latestReview && previousReview ? round2(latestReview.overall_score - previousReview.overall_score) : null,
      history,
    };
  });
}

export interface TeamMonthStats {
  totalEmployees: number;
  eligible: number;
  completed: number;
  pending: number;
  completionRate: number;
  averageScore: number | null;
  previousAverage: number | null;
  dimensionAverages: Record<DimensionKey, number> | null;
}

function average(values: number[]): number | null {
  return values.length ? round2(values.reduce((sum, v) => sum + v, 0) / values.length) : null;
}

export function teamMonthStats(
  employees: Employee[],
  reviews: Review[],
  month: string,
  previousMonth: string,
): TeamMonthStats {
  const eligible = employees.filter((e) => isEligibleForMonth(e, month));
  const monthReviews = reviews.filter((r) => r.review_month === month);
  const completed = new Set(monthReviews.map((r) => r.employee_id)).size;
  const previousReviews = reviews.filter((r) => r.review_month === previousMonth);

  return {
    totalEmployees: employees.length,
    eligible: eligible.length,
    completed,
    pending: Math.max(eligible.length - completed, 0),
    completionRate: eligible.length ? completed / eligible.length : 0,
    averageScore: average(monthReviews.map((r) => r.overall_score)),
    previousAverage: average(previousReviews.map((r) => r.overall_score)),
    dimensionAverages: monthReviews.length
      ? (Object.fromEntries(
          DIMENSIONS.map(({ key }) => [key, average(monthReviews.map((r) => r[key])) ?? 0]),
        ) as Record<DimensionKey, number>)
      : null,
  };
}

export interface TrendPoint {
  month: string;
  overall: number | null;
  output_quality: number | null;
  attendance: number | null;
  teamwork: number | null;
  count: number;
}

/** Average scores per month across the given reviews (team-wide or one employee). */
export function monthlyTrend(reviews: Review[], months: string[]): TrendPoint[] {
  return months.map((month) => {
    const inMonth = reviews.filter((r) => r.review_month === month);
    return {
      month,
      overall: average(inMonth.map((r) => r.overall_score)),
      output_quality: average(inMonth.map((r) => r.output_quality)),
      attendance: average(inMonth.map((r) => r.attendance)),
      teamwork: average(inMonth.map((r) => r.teamwork)),
      count: inMonth.length,
    };
  });
}

/** Overall-score change of each review versus that employee's previous review. */
export function deltasByReview(reviews: Review[]): Map<string, number | null> {
  const deltas = new Map<string, number | null>();
  for (const history of groupByEmployee(reviews).values()) {
    sortByMonth(history).forEach((review, index, sorted) => {
      deltas.set(review.id, index === 0 ? null : round2(review.overall_score - sorted[index - 1].overall_score));
    });
  }
  return deltas;
}

/** True when reviews were added, edited or deleted after the insight was generated. */
export function isInsightStale(cached: CachedInsight, reviews: Review[]): boolean {
  if (cached.review_count !== reviews.length) return true;
  const generatedAt = new Date(cached.generated_at).getTime();
  return reviews.some((r) => new Date(r.updated_at).getTime() > generatedAt);
}
