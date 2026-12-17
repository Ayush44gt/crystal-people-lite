import { COMMENT_MAX_LENGTH, COMMENT_MIN_LENGTH } from '../../shared/ai';
import { supabase } from '../lib/supabase';
import type { Review, ReviewInput } from '../types';
import { AppError, toAppError } from './errors';

/** Reviews visible to the caller, newest month first. RLS limits employees to their own. */
export async function listReviews(filters: { employeeId?: string } = {}): Promise<Review[]> {
  let query = supabase.from('reviews').select('*').order('review_month', { ascending: false });
  if (filters.employeeId) query = query.eq('employee_id', filters.employeeId);
  const { data, error } = await query;
  if (error) throw toAppError(error, 'load reviews');
  return data;
}

export async function getReview(id: string): Promise<Review | null> {
  const { data, error } = await supabase.from('reviews').select('*').eq('id', id).maybeSingle();
  if (error) throw toAppError(error, 'load this review');
  return data;
}

function validate(input: ReviewInput): string {
  const comment = input.comment.trim();
  if (comment.length < COMMENT_MIN_LENGTH || comment.length > COMMENT_MAX_LENGTH) {
    throw new AppError(`Comments must be ${COMMENT_MIN_LENGTH}–${COMMENT_MAX_LENGTH} characters.`, 'INVALID');
  }
  for (const value of Object.values(input.scores)) {
    if (!Number.isInteger(value) || value < 1 || value > 5) {
      throw new AppError('Every dimension needs a score from 1 to 5.', 'INVALID');
    }
  }
  return comment;
}

export async function createReview(input: ReviewInput): Promise<Review> {
  const comment = validate(input);
  const { data, error } = await supabase
    .from('reviews')
    .insert({
      employee_id: input.employeeId,
      review_month: input.reviewMonth,
      output_quality: input.scores.output_quality,
      attendance: input.scores.attendance,
      teamwork: input.scores.teamwork,
      manager_comment: comment,
    })
    .select()
    .single();
  if (error) throw toAppError(error, 'submit the review');
  return data;
}

/** Only scores and comment are editable; employee and month identify the review. */
export async function updateReview(id: string, input: ReviewInput): Promise<Review> {
  const comment = validate(input);
  const { data, error } = await supabase
    .from('reviews')
    .update({
      output_quality: input.scores.output_quality,
      attendance: input.scores.attendance,
      teamwork: input.scores.teamwork,
      manager_comment: comment,
    })
    .eq('id', id)
    .select()
    .single();
  if (error) throw toAppError(error, 'update the review');
  return data;
}

export async function deleteReview(id: string): Promise<void> {
  const { error, count } = await supabase.from('reviews').delete({ count: 'exact' }).eq('id', id);
  if (error) throw toAppError(error, 'delete the review');
  if (count === 0) throw new AppError('That review no longer exists or you cannot delete it.', 'NOT_FOUND');
}
