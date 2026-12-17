import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { homePathFor, useAuth } from '../hooks/useAuth';
import type { Role } from '../types';
import { FullScreenLoader } from './FullScreenLoader';

/** Route guard. The database enforces the same rules via RLS; this keeps the UI honest. */
export function RequireRole({ role, children }: { role: Role; children: ReactNode }) {
  const { state } = useAuth();
  const location = useLocation();

  if (state.status === 'loading') return <FullScreenLoader />;
  if (state.status === 'signed_out') {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  if (state.profile.role !== role) return <Navigate to={homePathFor(state.profile.role)} replace />;
  return <>{children}</>;
}
