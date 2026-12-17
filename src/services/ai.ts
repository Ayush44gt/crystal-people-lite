import type {
  AiInsight,
  HealthResponse,
  ImproveCommentRequest,
  ImproveCommentResponse,
  InsightsResponse,
} from '../../shared/ai';
import { supabase } from '../lib/supabase';
import type { CachedInsight } from '../types';
import { apiRequest } from './api';
import { toAppError } from './errors';

export function getAiHealth(): Promise<HealthResponse> {
  return apiRequest<HealthResponse>('/api/health');
}

/** The last stored AI analysis for an employee (read directly under RLS; no AI call). */
export async function getCachedInsight(employeeId: string): Promise<CachedInsight | null> {
  const { data, error } = await supabase.from('ai_insights').select('*').eq('employee_id', employeeId).maybeSingle();
  if (error) throw toAppError(error, 'load AI insights');
  return data ? { ...data, insight: data.insight as unknown as AiInsight } : null;
}

/** Generates (or returns the still-valid cached) AI Performance Insights. */
export function generateInsights(employeeId: string, refresh = false): Promise<InsightsResponse> {
  return apiRequest<InsightsResponse>('/api/ai/insights', { method: 'POST', body: { employeeId, refresh } });
}

/** Asks the AI for a clearer version of a draft comment. Never saves anything. */
export function improveComment(request: ImproveCommentRequest): Promise<ImproveCommentResponse> {
  return apiRequest<ImproveCommentResponse>('/api/ai/improve-comment', { method: 'POST', body: request });
}
