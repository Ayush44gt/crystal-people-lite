import { formatMonthLong, recentMonths } from '../../shared/months';
import { Select } from './ui/Field';

interface MonthSelectProps {
  id: string;
  value: string;
  onChange: (month: string) => void;
  /** Number of months to offer, ending with the current month. */
  count?: number;
  includeAll?: boolean;
  label: string;
  className?: string;
  disabled?: boolean;
}

export function MonthSelect({ id, value, onChange, count = 12, includeAll, label, className, disabled }: MonthSelectProps) {
  return (
    <Select id={id} aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className={className} disabled={disabled}>
      {includeAll && <option value="">All months</option>}
      {recentMonths(count).map((month) => (
        <option key={month} value={month}>
          {formatMonthLong(month)}
        </option>
      ))}
    </Select>
  );
}
