import { createHash } from 'crypto';
import { readdirSync, readFileSync } from 'fs';
import path from 'path';
import type { PoolClient } from 'pg';

/**
 * Numbered SQL migrations (db/migrations/NNNN_name.sql), applied in order and recorded in
 * schema_migrations with a checksum. Files never contain BEGIN/COMMIT: each runs inside a
 * transaction owned by this runner, together with its schema_migrations row, so a failed file
 * leaves no trace. An advisory lock stops two runners (deploy + manual invoke) racing.
 */
export interface MigrationFile {
  version: number;
  name: string;
  sha256: string;
  sql: string;
}

export interface AppliedMigration {
  version: number;
  name: string;
  sha256: string;
  appliedAt: string;
  baseline: boolean;
}

export class MigrationError extends Error {}

const LOCK_KEY = 361012; // arbitrary, fixed for this application
const FILE_RE = /^(\d{4})_([\w-]+)\.sql$/;

// Git on Windows may check files out with CRLF; hash the LF form so the checksum is stable.
export const checksum = (sql: string) => createHash('sha256').update(sql.replace(/\r\n/g, '\n')).digest('hex');

export function loadMigrations(dir: string): MigrationFile[] {
  const files = readdirSync(dir).filter((f) => FILE_RE.test(f)).sort();
  const seen = new Set<number>();
  return files.map((f) => {
    const [, num, name] = f.match(FILE_RE)!;
    const version = Number(num);
    if (seen.has(version)) throw new MigrationError(`Duplicate migration version ${num}`);
    seen.add(version);
    const sql = readFileSync(path.join(dir, f), 'utf8');
    if (/^\s*(BEGIN|COMMIT)\s*;\s*$/im.test(sql)) throw new MigrationError(`${f} must not contain BEGIN/COMMIT`);
    return { version, name, sha256: checksum(sql), sql };
  });
}

async function ensureTable(client: PoolClient) {
  await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    version INT PRIMARY KEY,
    name TEXT NOT NULL,
    sha256 CHAR(64) NOT NULL,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    applied_by TEXT NOT NULL DEFAULT current_user,
    baseline BOOLEAN NOT NULL DEFAULT false
  )`);
}

async function readApplied(client: PoolClient): Promise<AppliedMigration[]> {
  const { rows } = await client.query(
    'SELECT version, name, sha256, applied_at, baseline FROM schema_migrations ORDER BY version',
  );
  return rows.map((r) => ({
    version: r.version, name: r.name, sha256: r.sha256, appliedAt: new Date(r.applied_at).toISOString(), baseline: r.baseline,
  }));
}

/** Applied history must match the files: same name and checksum, and no applied version missing. */
export function verifyHistory(files: MigrationFile[], applied: AppliedMigration[]) {
  const byVersion = new Map(files.map((f) => [f.version, f]));
  for (const a of applied) {
    const f = byVersion.get(a.version);
    if (!f) throw new MigrationError(`Applied migration ${a.version} (${a.name}) has no file`);
    if (f.sha256 !== a.sha256) {
      throw new MigrationError(`Migration ${a.version} (${a.name}) changed after it was applied; add a new migration instead`);
    }
  }
}

async function withLock<T>(client: PoolClient, fn: () => Promise<T>): Promise<T> {
  await client.query('SELECT pg_advisory_lock($1)', [LOCK_KEY]);
  try {
    await ensureTable(client);
    return await fn();
  } finally {
    await client.query('SELECT pg_advisory_unlock($1)', [LOCK_KEY]).catch(() => undefined);
  }
}

export async function migrate(client: PoolClient, files: MigrationFile[]) {
  return withLock(client, async () => {
    const applied = await readApplied(client);
    verifyHistory(files, applied);
    const done = new Set(applied.map((a) => a.version));
    const ran: string[] = [];
    for (const f of files.filter((x) => !done.has(x.version))) {
      const started = Date.now();
      try {
        await client.query('BEGIN');
        await client.query(f.sql);
        await client.query('INSERT INTO schema_migrations (version, name, sha256) VALUES ($1, $2, $3)', [f.version, f.name, f.sha256]);
        await client.query('COMMIT');
      } catch (err) {
        await client.query('ROLLBACK').catch(() => undefined);
        throw new MigrationError(`Migration ${f.version} (${f.name}) failed: ${(err as Error).message}`);
      }
      ran.push(`${f.name} (${Date.now() - started} ms)`);
    }
    return { applied: ran, alreadyApplied: applied.length };
  });
}

/**
 * Mark migrations up to `upTo` as applied without running them, for a database that was built
 * by hand before the runner existed (the V4 environment and old local databases).
 */
export async function baseline(client: PoolClient, files: MigrationFile[], upTo: number) {
  return withLock(client, async () => {
    const applied = await readApplied(client);
    verifyHistory(files, applied);
    const done = new Set(applied.map((a) => a.version));
    const marked: string[] = [];
    for (const f of files.filter((x) => x.version <= upTo && !done.has(x.version))) {
      await client.query(
        'INSERT INTO schema_migrations (version, name, sha256, baseline) VALUES ($1, $2, $3, true)',
        [f.version, f.name, f.sha256],
      );
      marked.push(f.name);
    }
    return { baselined: marked };
  });
}

export async function status(client: PoolClient, files: MigrationFile[]) {
  await ensureTable(client);
  const applied = await readApplied(client);
  const done = new Set(applied.map((a) => a.version));
  let historyOk = true;
  let historyError: string | null = null;
  try {
    verifyHistory(files, applied);
  } catch (err) {
    historyOk = false;
    historyError = (err as Error).message;
  }
  return {
    applied,
    pending: files.filter((f) => !done.has(f.version)).map((f) => f.name),
    historyOk,
    historyError,
  };
}
