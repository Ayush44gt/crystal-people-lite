import { existsSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';
import type { Plugin } from 'vite';

type ApiHandler = (req: IncomingMessage, res: ServerResponse) => Promise<void>;

function readRawBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let data = '';
    req.setEncoding('utf8');
    req.on('data', (chunk: string) => (data += chunk));
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

function sendNotFound(res: ServerResponse) {
  res.statusCode = 404;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({ error: { code: 'NOT_FOUND', message: 'No such API endpoint.' } }));
}

/**
 * Serves the Vercel functions in /api during `vite dev`, so local development
 * needs no Vercel CLI. Mirrors the small part of the Vercel request/response
 * API the handlers use (req.body, res.status().json()).
 */
export function devApi(): Plugin {
  return {
    name: 'crystal-people:dev-api',
    apply: 'serve',
    configureServer(server) {
      const apiRoot = path.join(server.config.root, 'api');

      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url ?? '/', 'http://localhost');
        if (!url.pathname.startsWith('/api/')) return next();

        const file = path.join(server.config.root, `${url.pathname}.ts`);
        if (!file.startsWith(apiRoot + path.sep) || !existsSync(file)) return sendNotFound(res);

        try {
          const raw = await readRawBody(req);
          let body: unknown = raw;
          if (raw && req.headers['content-type']?.includes('application/json')) {
            try {
              body = JSON.parse(raw);
            } catch {
              body = raw;
            }
          }

          const vercelReq = Object.assign(req, { body, query: Object.fromEntries(url.searchParams), cookies: {} });
          const vercelRes = Object.assign(res, {
            status(code: number) {
              res.statusCode = code;
              return vercelRes;
            },
            json(data: unknown) {
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(data));
              return vercelRes;
            },
          });

          const mod = (await server.ssrLoadModule(file)) as { default: ApiHandler };
          await mod.default(vercelReq, vercelRes);
        } catch (error) {
          if (error instanceof Error) server.ssrFixStacktrace(error);
          next(error);
        }
      });
    },
  };
}
