import { Loader2 } from 'lucide-react';
import { LogoMark } from './Logo';

export function FullScreenLoader() {
  return (
    <div role="status" className="flex min-h-dvh flex-col items-center justify-center gap-4">
      <LogoMark className="size-10" />
      <Loader2 className="size-5 animate-spin text-slate-400" aria-hidden />
      <span className="sr-only">Loading Crystal People…</span>
    </div>
  );
}
