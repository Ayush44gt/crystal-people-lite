import { getInsights } from '../../server/insights.js';
import { HttpError, readBody, requireUuid, route, sendJson } from '../../server/http.js';
import { authenticate } from '../../server/supabase.js';

/** POST /api/ai/insights — AI Performance Insights for one employee. */
export default route('POST', async (req, res) => {
  const { db, profile } = await authenticate(req);
  const body = readBody(req);
  const employeeId = requireUuid(body.employeeId, 'employeeId');

  // RLS already hides other employees' data; this gives a clearer error.
  if (profile.role === 'employee' && profile.employee_id !== employeeId) {
    throw new HttpError(403, 'FORBIDDEN', 'You can only view your own insights.');
  }

  sendJson(res, 200, await getInsights(db, employeeId, body.refresh === true));
});
