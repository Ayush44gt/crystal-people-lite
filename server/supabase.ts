import type { VercelRequest } from '@vercel/node';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database, ProfileRow } from '../shared/database.js';
import { serverEnv } from './env.js';
import { HttpError } from './http.js';

export type Db = SupabaseClient<Database>;

export interface AuthContext {
  /** Client acting as the caller: every query is filtered by Row Level Security. */
  db: Db;
  userId: string;
  profile: ProfileRow;
}

const clientOptions = {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
};

function bearerToken(req: VercelRequest): string {
  const header = req.headers.authorization;
  const match = typeof header === 'string' ? /^Bearer\s+(.+)$/i.exec(header) : null;
  if (!match) throw new HttpError(401, 'UNAUTHENTICATED', 'Sign in to use this feature.');
  return match[1];
}

/**
 * Verifies the caller's Supabase session and returns a client scoped to them.
 * The AI endpoints read review data through this client, so they can never see
 * more than the signed-in user could see in the app itself.
 */
export async function authenticate(req: VercelRequest): Promise<AuthContext> {
  const url = serverEnv.supabaseUrl;
  const anonKey = serverEnv.supabaseAnonKey;
  if (!url || !anonKey) {
    throw new HttpError(500, 'INTERNAL', 'Supabase is not configured on the server.');
  }

  const token = bearerToken(req);
  const db = createClient<Database>(url, anonKey, {
    ...clientOptions,
    global: { headers: { Authorization: `Bearer ${token}` } },
  });

  const { data: userData, error: userError } = await db.auth.getUser(token);
  if (userError || !userData.user) {
    throw new HttpError(401, 'UNAUTHENTICATED', 'Your session has expired. Please sign in again.');
  }

  const { data: profile, error: profileError } = await db
    .from('profiles')
    .select('*')
    .eq('id', userData.user.id)
    .maybeSingle();
  if (profileError) throw profileError;
  if (!profile) throw new HttpError(403, 'FORBIDDEN', 'This account has no Crystal People profile.');

  return { db, userId: userData.user.id, profile };
}

let serviceClient: Db | null | undefined;

/** Service-role client for server-only writes (the AI insight cache). Null when not configured. */
export function getServiceClient(): Db | null {
  if (serviceClient !== undefined) return serviceClient;
  const url = serverEnv.supabaseUrl;
  const key = serverEnv.supabaseServiceRoleKey;
  serviceClient = url && key ? createClient<Database>(url, key, clientOptions) : null;
  return serviceClient;
}
