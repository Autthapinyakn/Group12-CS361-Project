// Copy runtime files that tsc does not emit into dist/:
//   certs/      RDS CA bundle (TLS verification)
//   migrations/ numbered SQL files applied by the db-admin Lambda
//   sample/     synthetic registrar export used by `db-admin seed-sample`
import { cpSync, mkdirSync } from 'fs';
cpSync('certs', 'dist/certs', { recursive: true });
cpSync('../db/migrations', 'dist/migrations', { recursive: true });
mkdirSync('dist/sample', { recursive: true });
cpSync('../db/sample-registrar/registrar_2569-1.csv', 'dist/sample/registrar_2569-1.csv');
console.log('copied certs, migrations and sample data -> dist/');
