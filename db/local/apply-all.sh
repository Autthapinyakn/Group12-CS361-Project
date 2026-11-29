#!/bin/sh
# Replaced in V5 by the migration runner (same code as the db-admin Lambda), so the local database
# and AWS are built the same way and the history is recorded in schema_migrations:
#   docker compose up -d db
#   cd backend && npm run db:migrate
# A local database built with the old script: `npx tsx scripts/db-admin.ts baseline 5` once.
echo "apply-all.sh is retired: run 'cd backend && npm run db:migrate' (see document/deploy/local-testing.md)" >&2
exit 1
