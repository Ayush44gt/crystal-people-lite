import type { Session } from '@supabase/supabase-js';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { queryClient } from '../lib/queryClient';
import { supabase } from '../lib/supabase';
import { AppError } from '../services/errors';
import type { Profile } from '../types';
import { AuthContext, type AuthState } from './auth-context';

const SIGNED_OUT: AuthState = { status: 'signed_out', session: null, profile: null };

async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
  if (error) throw new AppError("Couldn't load your profile. Please try again.", error.code);
  return data;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'loading', session: null, profile: null });

  useEffect(() => {
    let active = true;

    async function resolve(session: Session | null) {
      if (!session) {
        if (active) setState(SIGNED_OUT);
        return;
      }
      try {
        const profile = await fetchProfile(session.user.id);
        if (!active) return;
        if (!profile) {
          await supabase.auth.signOut();
          setState(SIGNED_OUT);
          return;
        }
        setState({ status: 'signed_in', session, profile });
      } catch {
        if (active) setState(SIGNED_OUT);
      }
    }

    supabase.auth.getSession().then(({ data }) => resolve(data.session));

    const { data: subscription } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        queryClient.clear();
        setState(SIGNED_OUT);
      } else if (event === 'TOKEN_REFRESHED' && session) {
        setState((prev) => (prev.status === 'signed_in' ? { ...prev, session } : prev));
      }
    });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    if (error || !data.session) {
      const message =
        error?.message === 'Invalid login credentials'
          ? 'Incorrect email or password.'
          : error?.message || 'Sign-in failed. Please try again.';
      throw new AppError(message, 'AUTH');
    }
    const profile = await fetchProfile(data.session.user.id);
    if (!profile) {
      await supabase.auth.signOut();
      throw new AppError('This account is not set up for Crystal People. Contact your administrator.', 'NO_PROFILE');
    }
    queryClient.clear();
    setState({ status: 'signed_in', session: data.session, profile });
    return profile;
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    queryClient.clear();
    setState(SIGNED_OUT);
  }, []);

  const value = useMemo(() => ({ state, signIn, signOut }), [state, signIn, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
