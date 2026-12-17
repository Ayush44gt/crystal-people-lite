// Contract between the AI endpoints (api/ai/*) and the frontend.

import type { DimensionKey } from './scoring.js';

export interface EvidencePoint {
  title: string;
  evidence: string;
}

export interface Recommendation {
  action: string;
  rationale: string;
}

export interface DevelopmentGoal {
  goal: string;
  measure: string;
}

export interface AiInsight {
  summary: string;
  strengths: EvidencePoint[];
  improvementAreas: EvidencePoint[];
  trendCommentary: string;
  recommendations: Recommendation[];
  developmentPlan: {
    focus: string;
    goals: DevelopmentGoal[];
    checkIn: string;
  };
  dataCaveats: string[];
}

export interface InsightsRequest {
  employeeId: string;
  /** Ignore the cache and generate a fresh analysis. */
  refresh?: boolean;
}

export interface InsightsResponse {
  status: 'ok' | 'no_reviews';
  insight: AiInsight | null;
  meta: {
    employeeName: string;
    reviewCount: number;
    periodStart: string | null;
    periodEnd: string | null;
    model: string | null;
    generatedAt: string | null;
    cached: boolean;
  };
}

export interface ImproveCommentRequest {
  employeeId: string;
  reviewMonth: string;
  scores: Record<DimensionKey, number>;
  draft: string;
}

export interface ConsistencyFlag {
  dimension: DimensionKey | 'general';
  note: string;
}

export interface CommentSuggestion {
  improvedComment: string;
  changes: string[];
  consistencyFlags: ConsistencyFlag[];
}

export interface ImproveCommentResponse {
  suggestion: CommentSuggestion;
  model: string;
}

export type ApiErrorCode =
  | 'BAD_REQUEST'
  | 'UNAUTHENTICATED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'METHOD_NOT_ALLOWED'
  | 'AI_NOT_CONFIGURED'
  | 'AI_RATE_LIMITED'
  | 'AI_UNAVAILABLE'
  | 'AI_BAD_RESPONSE'
  | 'INTERNAL';

export interface ApiErrorBody {
  error: { code: ApiErrorCode; message: string };
}

export interface HealthResponse {
  ok: true;
  ai: { configured: boolean; model: string };
}

export const COMMENT_MIN_LENGTH = 20;
export const COMMENT_MAX_LENGTH = 2000;
