import type { AiInsightRow, EmployeeRow, ProfileRow, ReviewRow } from '../../shared/database';
import type { AiInsight } from '../../shared/ai';
import type { DimensionKey } from '../../shared/scoring';

export type Employee = EmployeeRow;
export type Review = ReviewRow;
export type Profile = ProfileRow;
export type Role = ProfileRow['role'];

export type ReviewScores = Record<DimensionKey, number>;

export interface ReviewInput {
  employeeId: string;
  reviewMonth: string;
  scores: ReviewScores;
  comment: string;
}

export interface CachedInsight extends Omit<AiInsightRow, 'insight'> {
  insight: AiInsight;
}

export type ReviewStatus = 'reviewed' | 'pending' | 'not_eligible';

/** One row of the manager's team overview for a selected month. */
export interface TeamMemberSummary {
  employee: Employee;
  reviewCount: number;
  monthReview: Review | null;
  status: ReviewStatus;
  latestReview: Review | null;
  previousReview: Review | null;
  latestDelta: number | null;
  history: Review[];
}

export type { AiInsight, DimensionKey };
