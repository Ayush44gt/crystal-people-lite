import { useContext } from 'react';
import { AuthContext, type AuthContextValue } from '../context/auth-context';
import type { Profile } from '../types';

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}

/** For components rendered behind <RequireRole>, where a profile is guaranteed. */
export function useProfile(): Profile {
  const { state } = useAuth();
  if (state.status !== 'signed_in') throw new Error('useProfile used outside an authenticated route');
  return state.profile;
}

export function homePathFor(role: Profile['role']): string {
  return role === 'manager' ? '/manager' : '/me';
}
