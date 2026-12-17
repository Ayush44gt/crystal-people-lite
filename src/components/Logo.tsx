import { cn } from '../utils/cn';

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn('size-8', className)} aria-hidden>
      <rect width="32" height="32" rx="8" fill="#185674" />
      <path d="M16 6 24 13 16 26 8 13Z" fill="#d5ecf5" />
      <path d="M16 6 20 13 16 26 12 13Z" fill="#78c0da" />
      <path d="M8 13h16" stroke="#185674" strokeWidth="1.2" />
    </svg>
  );
}

export function Logo({ inverted = false }: { inverted?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <LogoMark />
      <div className="leading-tight">
        <p className={cn('text-sm font-semibold tracking-tight', inverted ? 'text-white' : 'text-slate-900')}>
          Crystal People
        </p>
        <p className={cn('text-[11px] font-medium', inverted ? 'text-brand-200' : 'text-slate-500')}>Crystal Group</p>
      </div>
    </div>
  );
}
