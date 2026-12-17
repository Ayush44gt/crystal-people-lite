// Review months are stored as `YYYY-MM-01` date strings. These helpers work on
// the string directly so no timezone conversion can shift a review into the
// wrong month.

const MONTHS_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function parts(monthKey: string): [number, number] {
  const [year, month] = monthKey.split('-').map(Number);
  return [year, month];
}

export function toMonthKey(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}-01`;
}

export function currentMonthKey(now: Date = new Date()): string {
  return toMonthKey(now.getFullYear(), now.getMonth() + 1);
}

export function addMonths(monthKey: string, delta: number): string {
  const [year, month] = parts(monthKey);
  const index = year * 12 + (month - 1) + delta;
  return toMonthKey(Math.floor(index / 12), (index % 12) + 1);
}

/** `count` months ending at `end` (inclusive), newest first. */
export function recentMonths(count: number, end: string = currentMonthKey()): string[] {
  return Array.from({ length: count }, (_, i) => addMonths(end, -i));
}

/** "August 2026" */
export function formatMonthLong(monthKey: string): string {
  const [year, month] = parts(monthKey);
  return `${MONTHS_LONG[month - 1]} ${year}`;
}

/** "Aug 2026" */
export function formatMonthShort(monthKey: string): string {
  const [year, month] = parts(monthKey);
  return `${MONTHS_LONG[month - 1].slice(0, 3)} ${year}`;
}

/** "Aug '26" — for chart axes. */
export function formatMonthCompact(monthKey: string): string {
  const [year, month] = parts(monthKey);
  return `${MONTHS_LONG[month - 1].slice(0, 3)} '${String(year).slice(2)}`;
}

/** Last calendar day of the month, as YYYY-MM-DD. */
export function monthEnd(monthKey: string): string {
  const [year, month] = parts(monthKey);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
}
