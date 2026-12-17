import { createClient } from '@supabase/supabase-js';
import type { Database } from '../../shared/database';
import { env } from './env';

/**
 * Browser client using the public anon key. Every query runs as the signed-in
 * user and is filtered by Row Level Security in Postgres.
 */
export const supabase = createClient<Database>(
  env.supabaseUrl || 'http://localhost:54321',
  env.supabaseAnonKey || 'missing-anon-key',
  { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'crystal-people-auth' } },
);
