// Run the db-admin commands against a database reachable from this machine (the local Docker DB).
// In AWS the same code runs as the db-admin Lambda inside the VPC.
//   npm run db:migrate              apply pending migrations
//   npm run db:status               migration history
//   npx tsx scripts/db-admin.ts baseline 5   mark 0001..0005 as applied (DB built by hand before V5)
//   npx tsx scripts/db-admin.ts seed-sample  import db/sample-registrar/registrar_2569-1.csv
import path from 'path';

process.env.DATABASE_URL ??= 'postgres://cs361:cs361-local-only@localhost:5432/cs361';
process.env.DB_SSL ??= 'disable';
process.env.DB_STATEMENT_TIMEOUT_MS ??= '120000';
process.env.MIGRATIONS_DIR ??= path.resolve(__dirname, '..', '..', 'db', 'migrations');
process.env.SAMPLE_DIR ??= path.resolve(__dirname, '..', '..', 'db', 'sample-registrar');

// Imported after the environment is set, because the db module reads it.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { handler } = require('../src/functions/dbAdmin') as typeof import('../src/functions/dbAdmin');

const [command = 'status', arg] = process.argv.slice(2);
const event = command === 'baseline' ? { command, upTo: Number(arg) } : command === 'purge-usage' ? { command, days: Number(arg ?? 180) } : { command };

handler(event).then((out) => {
  console.log(JSON.stringify(out, null, 2));
  process.exit(out.ok ? 0 : 1);
});
