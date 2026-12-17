import type { HealthResponse } from '../shared/ai.js';
import { serverEnv } from '../server/env.js';
import { isAiConfigured } from '../server/gemini.js';
import { route, sendJson } from '../server/http.js';

/** GET /api/health — lets the UI know up front whether AI features are available. */
export default route('GET', async (_req, res) => {
  const body: HealthResponse = { ok: true, ai: { configured: isAiConfigured(), model: serverEnv.geminiModel } };
  sendJson(res, 200, body);
});
