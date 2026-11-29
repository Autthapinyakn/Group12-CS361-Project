/**
 * db-admin Lambda: database maintenance from inside the VPC, because RDS has no public endpoint
 * from V5 on. Invoked by scripts/deploy.sh (`aws lambda invoke`) and by an EventBridge rule
 * (weekly retention purge). It has no API Gateway route, so only callers with AWS credentials for
 * this account can run it.
 *
 * Event: { "command": "status" | "migrate" | "baseline" | "seed-sample" | "purge-usage"
 *                    | "set-app-password" | "verify-app-role" | "drill-markers", ... }
 *   baseline:    { "upTo": 5 }   mark migrations 1..upTo as applied without running them
 *   purge-usage: { "days": 180 } delete usage events older than N days (default 180)
 * A scheduled EventBridge event has no "command"; it is treated as purge-usage.
 */
import { readFileSync } from 'fs';
import path from 'path';
import { Client } from 'pg';
import { query, sslConfig, withClient } from '../lib/db';
import { baseline, loadMigrations, migrate, status } from '../lib/migrate';
import { importBatch } from '../providers/registrarProvider';

const migrationsDir = () => process.env.MIGRATIONS_DIR ?? path.join(__dirname, '..', 'migrations');
const sampleDir = () => process.env.SAMPLE_DIR ?? path.join(__dirname, '..', 'sample');

interface AdminEvent {
  command?: string;
  upTo?: number;
  days?: number;
  'detail-type'?: string; // present on EventBridge scheduled events
}

async function purgeUsage(days: number) {
  const { rows } = await query("SELECT to_regclass('public.usage_events') AS t");
  if (!rows[0].t) return { deleted: 0, note: 'usage_events does not exist yet' };
  const res = await query('DELETE FROM usage_events WHERE occurred_at < now() - make_interval(days => $1)', [days]);
  return { deleted: res.rowCount ?? 0, olderThanDays: days };
}

/** Give the app_api role (migration 0007) LOGIN and the password from its Secrets Manager secret. */
async function setAppPassword() {
  const password = process.env.APP_DB_PASSWORD ?? '';
  if (!password) return { skipped: true, note: 'APP_DB_PASSWORD not set (template without AppDbSecretArn)' };
  if (!/^[A-Za-z0-9]{16,}$/.test(password)) throw new Error('unexpected app password format');
  await query(`ALTER ROLE app_api WITH LOGIN PASSWORD '${password}'`); // alphanumeric only, checked above
  return { role: 'app_api', login: true };
}

/**
 * Evidence for least privilege (E26): connect as app_api and confirm that reads and normal writes
 * work, while schema changes, migration-history edits and audit-log edits are refused.
 */
async function verifyAppRole() {
  const password = process.env.APP_DB_PASSWORD ?? '';
  if (!password) throw new Error('APP_DB_PASSWORD not set');
  const url = new URL(process.env.DATABASE_URL ?? '');
  url.username = 'app_api';
  url.password = password;
  const client = new Client({ connectionString: url.toString(), ssl: sslConfig(), statement_timeout: 5000 });
  await client.connect();
  const attempt = async (label: string, sql: string, expectAllowed: boolean) => {
    await client.query('BEGIN');
    try {
      await client.query(sql);
      return { check: label, expected: expectAllowed ? 'allowed' : 'denied', got: 'allowed', pass: expectAllowed };
    } catch (err) {
      return { check: label, expected: expectAllowed ? 'allowed' : 'denied', got: `denied: ${(err as Error).message}`, pass: !expectAllowed };
    } finally {
      await client.query('ROLLBACK'); // nothing is ever kept
    }
  };
  try {
    const who = await client.query('SELECT current_user AS u');
    const checks = [
      await attempt('read curricula', 'SELECT count(*) FROM curricula', true),
      await attempt('write usage event', "INSERT INTO usage_events (event_type) VALUES ('catalog_view')", true),
      await attempt('create table', 'CREATE TABLE app_api_probe (id int)', false),
      await attempt('drop table', 'DROP TABLE usage_events', false),
      await attempt('alter table', 'ALTER TABLE courses ADD COLUMN probe int', false),
      await attempt('update audit log', 'UPDATE curriculum_edit_log SET summary = summary WHERE false', false),
      await attempt('delete audit log', 'DELETE FROM curriculum_edit_log WHERE false', false),
      await attempt('edit migration history', 'DELETE FROM schema_migrations WHERE false', false),
    ];
    return { connectedAs: who.rows[0].u, allPassed: checks.every((c) => c.pass), checks };
  } finally {
    await client.end();
  }
}

async function run(event: AdminEvent) {
  const command = event.command ?? (event['detail-type'] === 'Scheduled Event' ? 'purge-usage' : undefined);
  switch (command) {
    case 'status': {
      const files = loadMigrations(migrationsDir());
      const migrations = await withClient((c) => status(c, files));
      const ssl = await query("SELECT current_setting('rds.force_ssl', true) AS force_ssl, version() AS version");
      const conn = await query('SELECT ssl FROM pg_stat_ssl WHERE pid = pg_backend_pid()');
      return {
        ...migrations,
        server: ssl.rows[0].version,
        forceSsl: ssl.rows[0].force_ssl,
        connectionUsesTls: conn.rows[0]?.ssl ?? null,
      };
    }
    case 'migrate': {
      const files = loadMigrations(migrationsDir());
      return withClient((c) => migrate(c, files));
    }
    case 'baseline': {
      if (!Number.isInteger(event.upTo) || (event.upTo as number) < 1) throw new Error('baseline needs an integer upTo');
      const files = loadMigrations(migrationsDir());
      return withClient((c) => baseline(c, files, event.upTo as number));
    }
    case 'seed-sample': {
      const csv = readFileSync(path.join(sampleDir(), 'registrar_2569-1.csv'), 'utf8');
      const result = await importBatch(
        csv,
        { fileName: 'registrar_2569-1.csv', asOf: { year: 2569, semester: 1 } },
        { email: 'db-admin', role: 'staff' },
      );
      return { duplicate: result.duplicate, status: result.batch.status, acceptedRows: result.batch.acceptedRows };
    }
    case 'purge-usage':
      return purgeUsage(Number.isInteger(event.days) ? (event.days as number) : 180);
    case 'set-app-password':
      return setAppPassword();
    case 'verify-app-role':
      return verifyAppRole();
    case 'drill-markers': {
      // Restore drill (scripts/restore-drill.sh): which marker questions survived the restore.
      const { rows } = await query(
        "SELECT question_text, created_at FROM questions WHERE question_text LIKE 'restore-drill marker%' ORDER BY created_at",
      );
      return { markers: rows.map((r) => ({ text: r.question_text, createdAt: new Date(r.created_at).toISOString() })) };
    }
    default:
      throw new Error(`Unknown command: ${String(command)}`);
  }
}

export const handler = async (event: AdminEvent) => {
  const started = Date.now();
  try {
    const result = await run(event ?? {});
    console.log(JSON.stringify({ level: 'info', command: event?.command ?? 'scheduled', ms: Date.now() - started }));
    return { ok: true, command: event?.command ?? 'purge-usage', ms: Date.now() - started, result };
  } catch (err) {
    console.error(JSON.stringify({ level: 'error', command: event?.command, error: (err as Error).message }));
    // A scheduled run must fail loudly so the Lambda Errors alarm fires.
    if (event?.['detail-type']) throw err;
    // Manual invokes return the message instead, so it is readable in `aws lambda invoke` output;
    // the deploy script checks "ok" and stops on false.
    return { ok: false, command: event?.command, error: (err as Error).message };
  }
};
