import type { Session } from '@supabase/supabase-js';
import { createContext } from 'react';
import type { Profile } from '../types';

export type AuthState =
  | { status: 'loading'; session: null; profile: null }
  | { status: 'signed_out'; session: null; profile: null }
  | { status: 'signed_in'; session: Session; profile: Profile };

export interface AuthContextValue {
  state: AuthState;
  signIn: (email: string, password: string) => Promise<Profile>;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
