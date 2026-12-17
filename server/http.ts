import type { VercelRequest, VercelResponse } from '@vercel/node';
import type { ApiErrorBody, ApiErrorCode } from '../shared/ai.js';

export class HttpError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;

  constructor(status: number, code: ApiErrorCode, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function sendJson(res: VercelResponse, status: number, body: unknown): void {
  res.setHeader('Cache-Control', 'no-store');
  res.status(status).json(body);
}

export function sendError(res: VercelResponse, error: unknown): void {
  if (error instanceof HttpError) {
    const body: ApiErrorBody = { error: { code: error.code, message: error.message } };
    sendJson(res, error.status, body);
    return;
  }
  console.error('[api] unexpected error', error);
  const body: ApiErrorBody = {
    error: { code: 'INTERNAL', message: 'Something went wrong on our side. Please try again.' },
  };
  sendJson(res, 500, body);
}

type Handler = (req: VercelRequest, res: VercelResponse) => Promise<void>;

/** Restricts a handler to one HTTP method and turns thrown errors into JSON responses. */
export function route(method: 'GET' | 'POST', handler: Handler): Handler {
  return async (req, res) => {
    try {
      if (req.method !== method) {
        res.setHeader('Allow', method);
        throw new HttpError(405, 'METHOD_NOT_ALLOWED', `Use ${method} for this endpoint.`);
      }
      await handler(req, res);
    } catch (error) {
      sendError(res, error);
    }
  };
}

export function readBody(req: VercelRequest): Record<string, unknown> {
  let body: unknown = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      throw new HttpError(400, 'BAD_REQUEST', 'Request body must be valid JSON.');
    }
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, 'BAD_REQUEST', 'Request body must be a JSON object.');
  }
  return body as Record<string, unknown>;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])-01$/;

export function requireUuid(value: unknown, field: string): string {
  if (typeof value !== 'string' || !UUID_RE.test(value)) {
    throw new HttpError(400, 'BAD_REQUEST', `${field} must be a valid id.`);
  }
  return value;
}

export function requireMonth(value: unknown, field: string): string {
  if (typeof value !== 'string' || !MONTH_RE.test(value)) {
    throw new HttpError(400, 'BAD_REQUEST', `${field} must be a month in YYYY-MM-01 format.`);
  }
  return value;
}

export function requireScore(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > 5) {
    throw new HttpError(400, 'BAD_REQUEST', `${field} must be a whole number from 1 to 5.`);
  }
  return value;
}
