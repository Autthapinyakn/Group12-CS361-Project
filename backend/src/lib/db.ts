import { Pool, type PoolClient, type QueryResultRow } from 'pg';
import { readFileSync } from 'fs';
import path from 'path';

/**
 * TLS is verified against the AWS RDS CA bundle (shipped in dist/certs). Set DB_SSL=disable only
 * for the local Docker database. Do not put sslmode in DATABASE_URL: it overrides this object.
 */
export function sslConfig() {
  if (process.env.DB_SSL === 'disable') return false;
  const caPath = process.env.DB_CA_PATH ?? path.join(__dirname, '..', 'certs', 'rds-global-bundle.pem');
  return { ca: readFileSync(caPath, 'utf8') };
}

let pool: Pool | null = null;

/**
 * Per-request database counters, logged with every API request (V6 measurements). A Lambda
 * execution environment handles one request at a time, so module-level counters are safe;
 * the handler calls resetDbStats() at the start of each request.
 */
const stats = { queries: 0, dbMs: 0, connectMs: 0 };
export function resetDbStats() {
  stats.queries = 0;
  stats.dbMs = 0;
  stats.connectMs = 0;
}
export const dbStats = () => ({ queries: stats.queries, dbMs: Math.round(stats.dbMs), connectMs: Math.round(stats.connectMs) });

function getPool(): Pool {
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: sslConfig(),
      // One Lambda execution environment serves one request at a time, so one connection is enough;
      // total connections then never exceed the function's concurrency.
      max: Number(process.env.DB_POOL_MAX ?? 1),
      connectionTimeoutMillis: 5000,
      idleTimeoutMillis: 30000,
      statement_timeout: Number(process.env.DB_STATEMENT_TIMEOUT_MS ?? 8000),
    });
    pool.on('error', (err) => console.error(JSON.stringify({ level: 'error', msg: 'idle client error', error: err.message })));
  }
  return pool;
}

const instrumented = new WeakSet<PoolClient>();

/** Count and time every promise-style query made through a checked-out client. */
function instrument(client: PoolClient): PoolClient {
  if (instrumented.has(client)) return client;
  const original = client.query.bind(client) as (...args: unknown[]) => unknown;
  (client as unknown as { query: (...args: unknown[]) => unknown }).query = (...args: unknown[]) => {
    const started = performance.now();
    stats.queries++;
    const result = original(...args);
    if (result && typeof (result as Promise<unknown>).finally === 'function') {
      return (result as Promise<unknown>).finally(() => {
        stats.dbMs += performance.now() - started;
      });
    }
    return result;
  };
  instrumented.add(client);
  return client;
}

async function connect(): Promise<PoolClient> {
  const started = performance.now();
  const client = await getPool().connect();
  stats.connectMs += performance.now() - started;
  return instrument(client);
}

export async function query<T extends QueryResultRow = any>(text: string, params: unknown[] = []) {
  const client = await connect();
  try {
    return await client.query<T>(text, params);
  } finally {
    client.release();
  }
}

/** Run fn with one dedicated client (no transaction), e.g. the migration runner. */
export async function withClient<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await connect();
  try {
    return await fn(client);
  } finally {
    client.release();
  }
}

export interface Actor {
  email: string | null;
  role: string | null;
}

/**
 * Runs fn in a transaction. The actor is stored in transaction-local settings that the audit
 * triggers read (see db/migrations/0003_migration_v4.sql), so every change is attributed to the signed-in user.
 */
export async function withTransaction<T>(actor: Actor | null, fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await connect();
  try {
    await client.query('BEGIN');
    if (actor) {
      await client.query("SELECT set_config('app.actor_email', $1, true), set_config('app.actor_role', $2, true)", [
        actor.email ?? 'unknown',
        actor.role ?? '',
      ]);
    }
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
}

/** Used by /health: a cheap round trip with a short timeout. */
export async function ping(): Promise<boolean> {
  const timeout = new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 2500));
  const check = query('SELECT 1').then(() => true, () => false);
  return Promise.race([check, timeout]);
}
