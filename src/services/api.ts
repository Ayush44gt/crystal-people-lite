import type { ApiErrorBody } from '../../shared/ai';
import { supabase } from '../lib/supabase';
import { ApiRequestError } from './errors';

/** Calls our serverless API with the caller's Supabase access token. */
export async function apiRequest<T>(path: string, init: { method?: 'GET' | 'POST'; body?: unknown } = {}): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;

  let response: Response;
  try {
    response = await fetch(path, {
      method: init.method ?? 'GET',
      headers: {
        Accept: 'application/json',
        ...(init.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    });
  } catch {
    throw new ApiRequestError('Network error. Check your connection and try again.', 'NETWORK');
  }

  const text = await response.text();
  let payload: unknown = null;
  try {
    payload = text ? JSON.parse(text) : null;
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const body = payload as Partial<ApiErrorBody> | null;
    throw new ApiRequestError(
      body?.error?.message ?? `The server responded with ${response.status}. Please try again.`,
      body?.error?.code ?? 'INTERNAL',
      response.status,
    );
  }
  return payload as T;
}
