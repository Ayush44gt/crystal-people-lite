import { Compass } from 'lucide-react';
import { ButtonLink } from '../components/ui/Button';
import { EmptyState } from '../components/ui/States';
import { homePathFor, useAuth } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export function NotFoundPage() {
  useDocumentTitle('Page not found');
  const { state } = useAuth();
  const home = state.status === 'signed_in' ? homePathFor(state.profile.role) : '/login';
  return (
    <div className="flex min-h-dvh items-center justify-center p-6">
      <EmptyState
        icon={<Compass />}
        title="Page not found"
        description="The page you're looking for doesn't exist or you don't have access to it."
        action={<ButtonLink to={home}>Go to {state.status === 'signed_in' ? 'your dashboard' : 'sign in'}</ButtonLink>}
      />
    </div>
  );
}
