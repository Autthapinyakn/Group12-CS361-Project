#!/usr/bin/env bash
# Run a db-admin Lambda command in the deployed system and keep the JSON result as evidence.
#
#   scripts/db-admin.sh status
#   scripts/db-admin.sh verify-app-role     # least-privilege evidence (E26)
#   scripts/db-admin.sh purge-usage         # what the weekly EventBridge rule runs
set -euo pipefail
source "$(dirname "$0")/lib.sh"
CMD=${1:?usage: db-admin.sh <status|migrate|seed-sample|verify-app-role|purge-usage>}
mkdir -p "$ROOT/evidence/v7"
OUT="$ROOT/evidence/v7/db-admin-$CMD-$TS.json"
db_admin "{\"command\":\"$CMD\"}" "$OUT" >/dev/null
jq . "$OUT"
echo "saved: ${OUT#"$ROOT"/}"
