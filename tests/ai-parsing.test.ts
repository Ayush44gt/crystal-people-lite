import { describe, expect, it } from 'vitest';
import { parseSuggestion } from '../server/comment.js';
import { HttpError } from '../server/http.js';
import { dataCaveats, parseInsight, reviewSignature } from '../server/insights.js';
import { computePerformanceStats } from '../shared/scoring.js';

const validInsight = {
  summary: 'Priya improved steadily.',
  strengths: [{ title: 'Reliability', evidence: 'Attendance 5/5 in Oct and Nov.' }],
  improvementAreas: [],
  trendCommentary: 'Overall rose from 2.67 to 4.67.',
  recommendations: [{ action: 'Share the scorecard method.', rationale: 'Manager asked for it in Nov.' }],
  developmentPlan: { focus: 'Carrier management', goals: [{ goal: 'Own the scorecard', measure: 'Output Quality ≥ 4' }], checkIn: 'Review at month end.' },
};

describe('parseInsight', () => {
  it('accepts a valid response and attaches server-side caveats', () => {
    const insight = parseInsight(validInsight, ['Only 2 reviews']);
    expect(insight.dataCaveats).toEqual(['Only 2 reviews']);
    expect(insight.improvementAreas).toEqual([]);
  });

  it('rejects responses missing required sections', () => {
    expect(() => parseInsight({ ...validInsight, summary: '' }, [])).toThrow(HttpError);
    expect(() => parseInsight({ ...validInsight, recommendations: [] }, [])).toThrow(HttpError);
    expect(() => parseInsight(null, [])).toThrow(HttpError);
  });

  it('caps list lengths', () => {
    const many = Array.from({ length: 6 }, (_, i) => ({ title: `T${i}`, evidence: 'E' }));
    expect(parseInsight({ ...validInsight, strengths: many }, []).strengths).toHaveLength(3);
  });
});

describe('dataCaveats', () => {
  const r = (month: string) => ({ review_month: month, output_quality: 3, attendance: 3, teamwork: 3 });
  it('explains single-review and gap limitations without asking the model', () => {
    expect(dataCaveats(computePerformanceStats([r('2026-11-01')]))[0]).toMatch(/single review \(November 2026\)/);
    expect(dataCaveats(computePerformanceStats([r('2026-08-01'), r('2026-10-01'), r('2026-11-01')]))).toEqual([
      'No review was recorded for Sep 2026.',
    ]);
  });
});

describe('reviewSignature', () => {
  const base = { id: 'a', review_month: '2026-11-01', output_quality: 3, attendance: 4, teamwork: 4, manager_comment: 'Good month overall.', updated_at: 't1' };
  it('is order-independent but changes when any review changes', () => {
    const other = { ...base, id: 'b', review_month: '2026-10-01' };
    expect(reviewSignature([base, other])).toBe(reviewSignature([other, base]));
    expect(reviewSignature([base])).not.toBe(reviewSignature([{ ...base, updated_at: 't2' }]));
  });
});

describe('parseSuggestion', () => {
  it('drops malformed consistency flags', () => {
    const suggestion = parseSuggestion({
      improvedComment: 'You delivered every route plan on time this month.',
      changes: ['Made it specific', 42],
      consistencyFlags: [{ dimension: 'teamwork', note: 'Scored 2 but praised.' }, { dimension: 'salary', note: 'x' }],
    });
    expect(suggestion.changes).toEqual(['Made it specific']);
    expect(suggestion.consistencyFlags).toEqual([{ dimension: 'teamwork', note: 'Scored 2 but praised.' }]);
  });

  it('rejects an empty rewrite', () => {
    expect(() => parseSuggestion({ improvedComment: 'ok', changes: [], consistencyFlags: [] })).toThrow(HttpError);
  });
});
