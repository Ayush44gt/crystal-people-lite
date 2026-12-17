import { classifyChange, type ChangeDirection } from '../../shared/scoring';

/** 4.333 → "4.3" */
export function formatScore(score: number | null | undefined): string {
  if (score === null || score === undefined || Number.isNaN(score)) return '—';
  return score.toFixed(1);
}

/**
 * 0.667 → "+0.67", -1 → "−1", 0.28 → "+0.28". Two decimals so the number never
 * rounds across the ±0.3 stable threshold and contradicts its badge.
 */
export function formatDelta(delta: number): string {
  const rounded = Math.round(delta * 100) / 100;
  if (rounded === 0) return '±0';
  const digits = Number.isInteger(rounded) ? 0 : 2;
  return `${rounded > 0 ? '+' : '−'}${Math.abs(rounded).toFixed(digits)}`;
}

const dateFormatter = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const dateTimeFormatter = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

/** "3 Dec 2026" */
export function formatDate(iso: string): string {
  return dateFormatter.format(new Date(iso));
}

export function formatDateTime(iso: string): string {
  return dateTimeFormatter.format(new Date(iso));
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

export type ScoreTone = 'excellent' | 'good' | 'fair' | 'low';

export function scoreTone(score: number): ScoreTone {
  if (score >= 4.5) return 'excellent';
  if (score >= 3.5) return 'good';
  if (score >= 2.5) return 'fair';
  return 'low';
}

export const TONE_LABEL: Record<ScoreTone, string> = {
  excellent: 'Excellent',
  good: 'Good',
  fair: 'Fair',
  low: 'Needs attention',
};

export function changeDirection(delta: number | null | undefined, threshold?: number): ChangeDirection | null {
  if (delta === null || delta === undefined) return null;
  return classifyChange(delta, threshold);
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}
