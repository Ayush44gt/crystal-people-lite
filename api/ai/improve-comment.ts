import { COMMENT_MAX_LENGTH, COMMENT_MIN_LENGTH } from '../../shared/ai.js';
import { improveComment } from '../../server/comment.js';
import { HttpError, readBody, requireMonth, requireScore, requireUuid, route, sendJson } from '../../server/http.js';
import { authenticate } from '../../server/supabase.js';

/** POST /api/ai/improve-comment — suggests a clearer review comment. Managers only; never saves anything. */
export default route('POST', async (req, res) => {
  const { db, profile } = await authenticate(req);
  if (profile.role !== 'manager') {
    throw new HttpError(403, 'FORBIDDEN', 'Only managers can use the comment assistant.');
  }

  const body = readBody(req);
  const scores = (body.scores ?? {}) as Record<string, unknown>;
  const draft = typeof body.draft === 'string' ? body.draft.trim() : '';
  if (draft.length < COMMENT_MIN_LENGTH || draft.length > COMMENT_MAX_LENGTH) {
    throw new HttpError(
      400,
      'BAD_REQUEST',
      `Write a draft of ${COMMENT_MIN_LENGTH}–${COMMENT_MAX_LENGTH} characters before asking AI to improve it.`,
    );
  }

  const result = await improveComment(db, {
    employeeId: requireUuid(body.employeeId, 'employeeId'),
    reviewMonth: requireMonth(body.reviewMonth, 'reviewMonth'),
    scores: {
      output_quality: requireScore(scores.output_quality, 'Output Quality'),
      attendance: requireScore(scores.attendance, 'Attendance'),
      teamwork: requireScore(scores.teamwork, 'Teamwork'),
    },
    draft,
  });
  sendJson(res, 200, result);
});
