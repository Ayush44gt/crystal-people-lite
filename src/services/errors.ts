import type { ApiErrorCode } from '../../shared/ai';

/** Error with a user-facing message. `code` lets callers react to specific failures. */
export class AppError extends Error {
  readonly code: string;
  readonly status?: number;

  constructor(message: string, code = 'UNKNOWN', status?: number) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.status = status;
  }
}

export class ApiRequestError extends AppError {
  declare readonly code: ApiErrorCode | 'NETWORK';
}

interface PostgrestLikeError {
  code?: string;
  message: string;
  details?: string | null;
}

/** Maps Postgres/PostgREST errors to messages a manager can act on. */
export function toAppError(error: PostgrestLikeError, context: string): AppError {
  switch (error.code) {
    case '23505':
      return new AppError('A review for this employee and month already exists. Edit that review instead.', 'DUPLICATE');
    case '23514':
      return new AppError('Some values are out of range. Scores must be 1–5 and comments at least 20 characters.', 'INVALID');
    case '22023':
      return new AppError(error.message, 'INVALID');
    case '42501':
      return new AppError("You don't have permission to do that.", 'FORBIDDEN');
    case 'PGRST116':
      return new AppError('That record no longer exists.', 'NOT_FOUND');
    default:
      console.error(`[${context}]`, error);
      return new AppError(`Couldn't ${context}. Please try again.`, error.code ?? 'UNKNOWN');
  }
}

export function errorMessage(error: unknown): string {
  if (error instanceof AppError) return error.message;
  if (error instanceof TypeError && /fetch/i.test(error.message)) {
    return 'Network error. Check your connection and try again.';
  }
  return 'Something went wrong. Please try again.';
}
