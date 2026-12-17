// Score maths shared by the UI and the AI endpoint. The AI narrates these
// numbers; it never calculates them, so trends shown on screen and trends the
// AI talks about always agree.

export type DimensionKey = 'output_quality' | 'attendance' | 'teamwork';

export interface DimensionMeta {
  key: DimensionKey;
  label: string;
  description: string;
}

export const DIMENSIONS: readonly DimensionMeta[] = [
  {
    key: 'output_quality',
    label: 'Output Quality',
    description: 'Accuracy, completeness and standard of work delivered.',
  },
  {
    key: 'attendance',
    label: 'Attendance',
    description: 'Punctuality, shift adherence and planned vs unplanned leave.',
  },
  {
    key: 'teamwork',
    label: 'Teamwork',
    description: 'Collaboration, communication and support for colleagues.',
  },
] as const;

export const SCORE_LABELS: Record<number, string> = {
  1: 'Needs significant improvement',
  2: 'Below expectations',
  3: 'Meets expectations',
  4: 'Exceeds expectations',
  5: 'Outstanding',
};

/** Overall-score movement smaller than this is treated as stable. */
export const STABLE_THRESHOLD = 0.3;

export type ChangeDirection = 'improved' | 'declined' | 'stable';
export type TrendDirection = 'improving' | 'declining' | 'stable' | 'insufficient_data';

export interface ScoredReview {
  review_month: string; // YYYY-MM-01
  output_quality: number;
  attendance: number;
  teamwork: number;
}

export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function overallScore(review: Pick<ScoredReview, DimensionKey>): number {
  return round2((review.output_quality + review.attendance + review.teamwork) / 3);
}

/**
 * Change in overall score between two reviews, computed from the raw scores so
 * two-point gains always read +0.67 (not +0.66 from subtracting rounded values).
 */
export function overallDelta(current: Pick<ScoredReview, DimensionKey>, previous: Pick<ScoredReview, DimensionKey>): number {
  const sum = (r: Pick<ScoredReview, DimensionKey>) => r.output_quality + r.attendance + r.teamwork;
  return round2((sum(current) - sum(previous)) / 3);
}

export function classifyChange(delta: number, threshold = STABLE_THRESHOLD): ChangeDirection {
  // Round first: 4.3 - 4.0 is 0.2999… in floating point and must still count as +0.30.
  const rounded = round2(delta);
  if (rounded >= threshold) return 'improved';
  if (rounded <= -threshold) return 'declined';
  return 'stable';
}

/** Least-squares slope of `values` against their index (change per review). */
export function slope(values: number[]): number {
  const n = values.length;
  if (n < 2) return 0;
  const meanX = (n - 1) / 2;
  const meanY = values.reduce((sum, v) => sum + v, 0) / n;
  let num = 0;
  let den = 0;
  values.forEach((y, x) => {
    num += (x - meanX) * (y - meanY);
    den += (x - meanX) ** 2;
  });
  return num / den;
}

export interface SeriesTrend {
  direction: TrendDirection;
  /** Fitted change from the first to the last review in the window. */
  change: number;
  average: number;
  first: number | null;
  latest: number | null;
}

export function seriesTrend(values: number[]): SeriesTrend {
  if (values.length === 0) {
    return { direction: 'insufficient_data', change: 0, average: 0, first: null, latest: null };
  }
  const average = round2(values.reduce((sum, v) => sum + v, 0) / values.length);
  const first = values[0];
  const latest = values[values.length - 1];
  if (values.length < 2) {
    return { direction: 'insufficient_data', change: 0, average, first, latest };
  }
  const change = round2(slope(values) * (values.length - 1));
  const verdict = classifyChange(change);
  const direction: TrendDirection =
    verdict === 'improved' ? 'improving' : verdict === 'declined' ? 'declining' : 'stable';
  return { direction, change, average, first, latest };
}

export interface PerformanceStats {
  reviewCount: number;
  firstMonth: string | null;
  latestMonth: string | null;
  overall: SeriesTrend;
  dimensions: Record<DimensionKey, SeriesTrend>;
  /** Latest minus previous review, when there are at least two reviews. */
  latestChange: { overall: number; dimensions: Record<DimensionKey, number> } | null;
  strongestDimension: DimensionKey | null;
  weakestDimension: DimensionKey | null;
  /** Months between the first and latest review that have no review. */
  missingMonths: string[];
}

export function sortByMonth<T extends { review_month: string }>(reviews: T[], order: 'asc' | 'desc' = 'asc'): T[] {
  const sorted = [...reviews].sort((a, b) => a.review_month.localeCompare(b.review_month));
  return order === 'asc' ? sorted : sorted.reverse();
}

export function monthsBetween(startMonth: string, endMonth: string): string[] {
  const months: string[] = [];
  let [year, month] = startMonth.split('-').map(Number);
  const [endYear, endMonthNum] = endMonth.split('-').map(Number);
  while (year < endYear || (year === endYear && month <= endMonthNum)) {
    months.push(`${year}-${String(month).padStart(2, '0')}-01`);
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  return months;
}

export function computePerformanceStats(reviews: ScoredReview[]): PerformanceStats {
  const sorted = sortByMonth(reviews);
  const overallSeries = sorted.map(overallScore);
  const dimensions = Object.fromEntries(
    DIMENSIONS.map(({ key }) => [key, seriesTrend(sorted.map((r) => r[key]))]),
  ) as Record<DimensionKey, SeriesTrend>;

  let latestChange: PerformanceStats['latestChange'] = null;
  if (sorted.length >= 2) {
    const latest = sorted[sorted.length - 1];
    const previous = sorted[sorted.length - 2];
    latestChange = {
      overall: overallDelta(latest, previous),
      dimensions: Object.fromEntries(
        DIMENSIONS.map(({ key }) => [key, latest[key] - previous[key]]),
      ) as Record<DimensionKey, number>,
    };
  }

  let strongestDimension: DimensionKey | null = null;
  let weakestDimension: DimensionKey | null = null;
  if (sorted.length > 0) {
    const ranked = [...DIMENSIONS].sort((a, b) => dimensions[b.key].average - dimensions[a.key].average);
    const top = ranked[0];
    const bottom = ranked[ranked.length - 1];
    // Only call out a strongest/weakest area when the averages actually differ.
    if (dimensions[top.key].average - dimensions[bottom.key].average >= 0.25) {
      strongestDimension = top.key;
      weakestDimension = bottom.key;
    }
  }

  const firstMonth = sorted[0]?.review_month ?? null;
  const latestMonth = sorted[sorted.length - 1]?.review_month ?? null;
  const reviewed = new Set(sorted.map((r) => r.review_month));
  const missingMonths =
    firstMonth && latestMonth ? monthsBetween(firstMonth, latestMonth).filter((m) => !reviewed.has(m)) : [];

  return {
    reviewCount: sorted.length,
    firstMonth,
    latestMonth,
    overall: seriesTrend(overallSeries),
    dimensions,
    latestChange,
    strongestDimension,
    weakestDimension,
    missingMonths,
  };
}
