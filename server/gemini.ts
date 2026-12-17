import { ApiError, GoogleGenAI, ThinkingLevel, type GenerateContentConfig } from '@google/genai';
import { serverEnv } from './env.js';
import { HttpError } from './http.js';

let client: GoogleGenAI | null = null;

function getClient(): GoogleGenAI {
  const apiKey = serverEnv.geminiApiKey;
  if (!apiKey) {
    throw new HttpError(503, 'AI_NOT_CONFIGURED', 'AI features are not configured on this deployment.');
  }
  client ??= new GoogleGenAI({ apiKey });
  return client;
}

export function isAiConfigured(): boolean {
  return Boolean(serverEnv.geminiApiKey);
}

/** Keep reasoning short: these are small, well-specified tasks and users are waiting. */
function thinkingConfig(model: string): GenerateContentConfig['thinkingConfig'] {
  if (model.startsWith('gemini-2.5')) return { thinkingBudget: 0 };
  if (model.startsWith('gemini-3')) return { thinkingLevel: ThinkingLevel.LOW };
  return undefined;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

interface GenerateJsonOptions {
  systemInstruction: string;
  prompt: string;
  /** JSON Schema the model's output must follow (structured output). */
  schema: Record<string, unknown>;
  temperature?: number;
}

/**
 * Calls Gemini with structured JSON output and returns the parsed object.
 * Retries once on rate limits / transient upstream errors, then maps failures
 * to API errors the frontend knows how to present.
 */
export async function generateJson({
  systemInstruction,
  prompt,
  schema,
  temperature = 0.3,
}: GenerateJsonOptions): Promise<{ data: unknown; model: string }> {
  const ai = getClient();
  const model = serverEnv.geminiModel;

  for (let attempt = 1; ; attempt += 1) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction,
          temperature,
          responseMimeType: 'application/json',
          responseJsonSchema: schema,
          thinkingConfig: thinkingConfig(model),
        },
      });

      const text = response.text;
      if (!text) {
        throw new HttpError(502, 'AI_BAD_RESPONSE', 'The AI returned an empty response. Please try again.');
      }
      try {
        return { data: JSON.parse(text), model };
      } catch {
        throw new HttpError(502, 'AI_BAD_RESPONSE', 'The AI returned a malformed response. Please try again.');
      }
    } catch (error) {
      if (error instanceof HttpError) throw error;

      const status = error instanceof ApiError ? error.status : undefined;
      const retryable = status === 429 || status === 500 || status === 503 || status === undefined;
      if (retryable && attempt < 2) {
        await sleep(status === 429 ? 2500 : 1000);
        continue;
      }

      console.error('[gemini] request failed', { status, message: (error as Error).message });
      if (status === 429) {
        throw new HttpError(
          429,
          'AI_RATE_LIMITED',
          'The AI service is receiving too many requests right now. Please wait a minute and retry.',
        );
      }
      if (status === 400 || status === 401 || status === 403 || status === 404) {
        throw new HttpError(503, 'AI_NOT_CONFIGURED', 'The AI service rejected our configuration. Please contact an admin.');
      }
      throw new HttpError(503, 'AI_UNAVAILABLE', 'The AI service is temporarily unavailable. Please try again shortly.');
    }
  }
}
