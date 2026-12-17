import { describe, expect, it } from 'vitest';
import { addMonths, currentMonthKey, formatMonthCompact, formatMonthLong, monthEnd, recentMonths } from '../shared/months.js';
import { monthsBetween } from '../shared/scoring.js';

describe('month helpers', () => {
  it('adds and subtracts months across year boundaries', () => {
    expect(addMonths('2026-12-01', 1)).toBe('2027-01-01');
    expect(addMonths('2026-01-01', -1)).toBe('2025-12-01');
    expect(addMonths('2026-06-01', -18)).toBe('2024-12-01');
  });

  it('derives the current month from local time', () => {
    expect(currentMonthKey(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-01');
  });

  it('lists recent months newest first', () => {
    expect(recentMonths(3, '2026-02-01')).toEqual(['2026-02-01', '2026-01-01', '2025-12-01']);
  });

  it('formats months without timezone drift', () => {
    expect(formatMonthLong('2026-08-01')).toBe('August 2026');
    expect(formatMonthCompact('2026-08-01')).toBe("Aug '26");
    expect(monthEnd('2028-02-01')).toBe('2028-02-29');
  });

  it('enumerates inclusive month ranges', () => {
    expect(monthsBetween('2026-11-01', '2027-02-01')).toEqual([
      '2026-11-01',
      '2026-12-01',
      '2027-01-01',
      '2027-02-01',
    ]);
  });
});
