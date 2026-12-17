import { Settings } from 'lucide-react';
import { EmptyState } from '../components/ui/States';

/** Shown when the build has no Supabase configuration, instead of failing with cryptic errors. */
export function ConfigErrorPage() {
  return (
    <div className="flex min-h-dvh items-center justify-center p-6">
      <EmptyState
        icon={<Settings />}
        title="Crystal People isn't configured yet"
        description={
          <>
            Set <code className="font-mono text-slate-700">VITE_SUPABASE_URL</code> and{' '}
            <code className="font-mono text-slate-700">VITE_SUPABASE_ANON_KEY</code> (see <code>.env.example</code>) and
            rebuild.
          </>
        }
      />
    </div>
  );
}
