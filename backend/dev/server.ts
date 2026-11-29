/**
 * Local development server (never deployed). It
 *  - serves the static frontend from ../frontend at http://localhost:3001/
 *  - forwards /api/* to the Lambda handler as an API Gateway HTTP API (payload v2) event
 *  - plays the JWT authorizer: it copies the claims of the Bearer token into requestContext WITHOUT
 *    verifying the signature, so the frontend's local "dev sign-in" can act as any role.
 * In AWS, API Gateway verifies Cognito's signature; an unsigned dev token is rejected there.
 *
 * Usage: npm run dev   (needs the local database: docker compose up -d db)
 */
import http from 'http';
import { readFile } from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';

if (process.env.NODE_ENV === 'production') {
  throw new Error('dev/server.ts must not run in production');
}
process.env.DATABASE_URL ??= 'postgres://cs361:cs361-local-only@localhost:5432/cs361';
process.env.DB_SSL ??= 'disable';
process.env.DB_POOL_MAX ??= '5';
process.env.ALLOWED_ORIGINS ??= 'http://localhost:3001,http://127.0.0.1:3001';

// Imported after the environment is set, because the handler reads it.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { handler } = require('../src/functions/api') as typeof import('../src/functions/api');

const PORT = Number(process.env.PORT ?? 3001);
const FRONTEND = path.resolve(__dirname, '..', '..', 'frontend');
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon',
};

function claimsFrom(authorization: string | undefined): Record<string, unknown> | undefined {
  const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return undefined;
  try {
    const payload = token.split('.')[1];
    return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch {
    return undefined;
  }
}

async function readBody(req: http.IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  return Buffer.concat(chunks).toString('utf8');
}

async function serveStatic(urlPath: string, res: http.ServerResponse) {
  const rel = decodeURIComponent(urlPath === '/' ? '/index.html' : urlPath);
  const file = path.resolve(FRONTEND, '.' + rel);
  if (!file.startsWith(FRONTEND)) {
    res.writeHead(403).end();
    return;
  }
  try {
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://${req.headers.host}`);
  if (!url.pathname.startsWith('/api/') && url.pathname !== '/api') {
    await serveStatic(url.pathname, res);
    return;
  }
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': req.headers.origin ?? '*',
      'Access-Control-Allow-Headers': 'Authorization,Content-Type',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
    }).end();
    return;
  }
  const rawPath = url.pathname.replace(/^\/api/, '') || '/';
  const headers = Object.fromEntries(Object.entries(req.headers).map(([k, v]) => [k, Array.isArray(v) ? v.join(',') : v ?? '']));
  const claims = claimsFrom(req.headers.authorization);
  const body = await readBody(req);
  const event: any = {
    version: '2.0',
    routeKey: '$default',
    rawPath,
    rawQueryString: url.searchParams.toString(),
    headers,
    queryStringParameters: url.searchParams.size ? Object.fromEntries(url.searchParams) : undefined,
    body: body || undefined,
    isBase64Encoded: false,
    requestContext: {
      http: { method: req.method, path: rawPath, sourceIp: '127.0.0.1', userAgent: headers['user-agent'] },
      requestId: randomUUID(),
      authorizer: claims ? { jwt: { claims, scopes: [] } } : undefined,
    },
  };
  const result = (await (handler as any)(event, {} as any, () => undefined)) as { statusCode: number; headers?: Record<string, string>; body?: string };
  res.writeHead(result.statusCode, result.headers);
  res.end(result.body);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Dev server: http://localhost:${PORT}/  (API at /api, frontend from ${FRONTEND})`);
});
