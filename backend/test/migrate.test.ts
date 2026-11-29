import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import path from 'path';
import { checksum, loadMigrations, MigrationError, verifyHistory } from '../src/lib/migrate';

const repoMigrations = path.join(__dirname, '..', '..', 'db', 'migrations');

function dirWith(files: Record<string, string>) {
  const dir = mkdtempSync(path.join(tmpdir(), 'mig-'));
  for (const [name, sql] of Object.entries(files)) writeFileSync(path.join(dir, name), sql);
  return dir;
}

test('repository migrations load in order without BEGIN/COMMIT', () => {
  const files = loadMigrations(repoMigrations);
  assert.ok(files.length >= 5);
  assert.deepEqual(files.map((f) => f.version), [...files.map((f) => f.version)].sort((a, b) => a - b));
  assert.equal(files[0].name, 'schema_v3');
});

test('checksum ignores CRLF vs LF', () => {
  assert.equal(checksum('SELECT 1;\r\nSELECT 2;\r\n'), checksum('SELECT 1;\nSELECT 2;\n'));
});

test('a file with its own transaction is rejected', () => {
  const dir = dirWith({ '0001_a.sql': 'BEGIN;\nSELECT 1;\nCOMMIT;\n' });
  assert.throws(() => loadMigrations(dir), MigrationError);
});

test('duplicate versions are rejected', () => {
  const dir = dirWith({ '0001_a.sql': 'SELECT 1;', '0001_b.sql': 'SELECT 2;' });
  assert.throws(() => loadMigrations(dir), /Duplicate/);
});

test('history check catches an edited or missing migration', () => {
  const files = loadMigrations(dirWith({ '0001_a.sql': 'SELECT 1;', '0002_b.sql': 'SELECT 2;' }));
  const ok = files.map((f) => ({ version: f.version, name: f.name, sha256: f.sha256, appliedAt: '', baseline: false }));
  assert.doesNotThrow(() => verifyHistory(files, ok));
  assert.throws(() => verifyHistory(files, [{ ...ok[0], sha256: 'x'.repeat(64) }]), /changed after it was applied/);
  assert.throws(() => verifyHistory(files, [...ok, { ...ok[0], version: 3, name: 'gone' }]), /has no file/);
});
