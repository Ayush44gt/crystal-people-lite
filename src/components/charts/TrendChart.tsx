import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatMonthCompact, formatMonthLong } from '../../../shared/months';
import { DIMENSIONS } from '../../../shared/scoring';
import type { TrendPoint } from '../../lib/analytics';
import { DIMENSION_HEX } from '../../utils/dimensions';

interface TrendChartProps {
  data: TrendPoint[];
  height?: number;
  /** Accessible summary read by screen readers instead of the SVG. */
  summary: string;
}

const SERIES = [
  { key: 'overall', label: 'Overall', color: '#0f2737', width: 2.5 },
  ...DIMENSIONS.map(({ key, label }) => ({ key, label, color: DIMENSION_HEX[key], width: 1.5 })),
] as const;

interface TooltipEntry {
  dataKey?: string | number;
  value?: number | string | null;
  color?: string;
  name?: string | number;
}

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: TooltipEntry[]; label?: string }) {
  if (!active || !payload?.length || !label) return null;
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-pop">
      <p className="mb-1 font-semibold text-slate-900">{formatMonthLong(label)}</p>
      {payload.map((entry) => (
        <div key={String(entry.dataKey)} className="flex items-center justify-between gap-6 py-0.5">
          <span className="flex items-center gap-1.5 text-slate-600">
            <span className="size-2 rounded-full" style={{ background: entry.color }} />
            {entry.name}
          </span>
          <span className="tabular font-semibold text-slate-900">
            {typeof entry.value === 'number' ? entry.value.toFixed(entry.dataKey === 'overall' ? 2 : 1) : '—'}
          </span>
        </div>
      ))}
    </div>
  );
}

export function TrendChart({ data, height = 280, summary }: TrendChartProps) {
  return (
    <figure>
      <figcaption className="sr-only">{summary}</figcaption>
      <div style={{ height }} aria-hidden>
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 640, height }}>
          <LineChart data={data} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
            <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="month"
              tickFormatter={formatMonthCompact}
              tick={{ fontSize: 12, fill: '#64748b' }}
              tickLine={false}
              axisLine={{ stroke: '#e2e8f0' }}
              interval="preserveStartEnd"
            />
            <YAxis
              domain={[1, 5]}
              ticks={[1, 2, 3, 4, 5]}
              tick={{ fontSize: 12, fill: '#64748b' }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip content={<ChartTooltip />} cursor={{ stroke: '#cbd5e1' }} />
            <Legend
              iconType="circle"
              iconSize={8}
              wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
              formatter={(value) => <span className="text-slate-600">{value}</span>}
            />
            {SERIES.map((series) => (
              <Line
                key={series.key}
                type="monotone"
                dataKey={series.key}
                name={series.label}
                stroke={series.color}
                strokeWidth={series.width}
                dot={{ r: series.key === 'overall' ? 3 : 2, strokeWidth: 0, fill: series.color }}
                activeDot={{ r: 5 }}
                connectNulls
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}
