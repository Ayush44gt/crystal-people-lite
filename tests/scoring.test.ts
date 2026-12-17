import { describe, expect, it } from 'vitest';
import { classifyChange, computePerformanceStats, overallDelta, overallScore, seriesTrend, slope } from '../shared/scoring.js';

const review = (month: string, oq: number, att: number, tw: number) => ({
  review_month: `2026-${month}-01`,
  output_quality: oq,
  attendance: att,
  teamwork: tw,
});

describe('overallScore', () => {
  it('averages the three dimensions to two decimals', () => {
    expect(overallScore({ output_quality: 4, attendance: 5, teamwork: 4 })).toBe(4.33);
    expect(overallScore({ output_quality: 3, attendance: 3, teamwork: 3 })).toBe(3);
  });
});

describe('overallDelta', () => {
  it('uses raw scores so equal gains never differ by a rounding cent', () => {
    expect(overallDelta({ output_quality: 3, attendance: 4, teamwork: 3 }, { output_quality: 3, attendance: 2, teamwork: 3 })).toBe(0.67);
    expect(overallDelta({ output_quality: 4, attendance: 4, teamwork: 4 }, { output_quality: 3, attendance: 4, teamwork: 3 })).toBe(0.67);
    expect(overallDelta({ output_quality: 3, attendance: 3, teamwork: 3 }, { output_quality: 3, attendance: 3, teamwork: 3 })).toBe(0);
  });
});

describe('classifyChange', () => {
  it('treats small movements as stable', () => {
    expect(classifyChange(0.29)).toBe('stable');
    expect(classifyChange(-0.29)).toBe('stable');
  });
  it('is not fooled by floating-point noise at the threshold', () => {
    expect(classifyChange(4.3 - 4.0)).toBe('improved');
    expect(classifyChange(3.7 - 4.0)).toBe('declined');
  });
  it('flags a one-point dimension change or a third of a point overall', () => {
    expect(classifyChange(1)).toBe('improved');
    expect(classifyChange(-0.33)).toBe('declined');
  });
});

describe('seriesTrend', () => {
  it('needs at least two reviews to call a trend', () => {
    expect(seriesTrend([]).direction).toBe('insufficient_data');
    expect(seriesTrend([4]).direction).toBe('insufficient_data');
    expect(seriesTrend([4]).latest).toBe(4);
  });
  it('uses the fitted slope so one noisy month does not flip the verdict', () => {
    expect(slope([1, 2, 3])).toBeCloseTo(1);
    expect(seriesTrend([2.67, 2.67, 3.33, 4, 4.33, 4.67]).direction).toBe('improving');
    expect(seriesTrend([4.33, 4, 3.67, 3.33, 2.67, 2.67]).direction).toBe('declining');
    expect(seriesTrend([3.33, 3.67, 3.33, 3.67, 3.33]).direction).toBe('stable');
  });
});

describe('computePerformanceStats', () => {
  it('handles an employee with no reviews', () => {
    const stats = computePerformanceStats([]);
    expect(stats.reviewCount).toBe(0);
    expect(stats.latestChange).toBeNull();
    expect(stats.overall.direction).toBe('insufficient_data');
    expect(stats.missingMonths).toEqual([]);
  });

  it('sorts by month, computes month-on-month change and finds gaps', () => {
    const stats = computePerformanceStats([
      review('09', 4, 4, 2),
      review('06', 3, 4, 2),
      review('07', 3, 5, 3),
    ]);
    expect(stats.firstMonth).toBe('2026-06-01');
    expect(stats.latestMonth).toBe('2026-09-01');
    expect(stats.missingMonths).toEqual(['2026-08-01']);
    expect(stats.latestChange?.dimensions).toEqual({ output_quality: 1, attendance: -1, teamwork: -1 });
    expect(stats.strongestDimension).toBe('attendance');
    expect(stats.weakestDimension).toBe('teamwork');
  });

  it('does not invent a strongest/weakest area when dimensions are level', () => {
    const stats = computePerformanceStats([review('06', 4, 4, 4), review('07', 4, 4, 4)]);
    expect(stats.strongestDimension).toBeNull();
    expect(stats.weakestDimension).toBeNull();
  });
});
