import type { ReactNode } from 'react';
import { Card } from './ui/Card';

interface StatCardProps {
  label: string;
  value: ReactNode;
  icon: ReactNode;
  footer?: ReactNode;
}

export function StatCard({ label, value, icon, footer }: StatCardProps) {
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium text-slate-500">{label}</p>
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-slate-500 ring-1 ring-slate-200 [&>svg]:size-4">
          {icon}
        </span>
      </div>
      <div className="tabular mt-2 text-2xl font-semibold tracking-tight text-slate-900">{value}</div>
      {footer && <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">{footer}</div>}
    </Card>
  );
}
