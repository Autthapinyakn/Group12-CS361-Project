#!/usr/bin/env bash
# Restore drill (V7, E27): measure RPO and RTO of restoring the database from a snapshot.
#   1. marker A (before the snapshot)   2. manual snapshot   3. marker B (after the snapshot)
#   4. deploy.sh --snapshot <id>: the data stack replaces the instance with one restored from the
#      snapshot, the app stack gets the new endpoint      5. which markers survived?
# RPO = data written after the snapshot is lost (marker B);  RTO = step 4 until the smoke test passes.
# After this, keep deploying with the same snapshot (deploy.sh reads it from the stack).
# Takes ~30-45 minutes; start with at least 1.5 hours left in the lab session.
#
#   scripts/restore-drill.sh
set -euo pipefail
source "$(dirname "$0")/lib.sh"
start_log v7 restore-drill

API=$(stack_output "$APP_STACK" ApiUrl)
DB_ID=$(stack_output "$DATA_STACK" DbInstanceId)
marker() { curl -s -o /dev/null -w '%{http_code}' -X POST "$API/qa/questions" -H 'Content-Type: application/json' \
  --data "{\"question\": \"restore-drill marker $1 $TS\"}"; }

step "marker A (before snapshot)"
echo "POST -> $(marker A)   at $(date -u +%H:%M:%SZ)"

step "snapshot"
SNAP="g12-drill-$(date -u +%Y%m%d%H%M)"
aws rds create-db-snapshot --db-instance-identifier "$DB_ID" --db-snapshot-identifier "$SNAP" >/dev/null
aws rds wait db-snapshot-available --db-snapshot-identifier "$SNAP"
aws rds describe-db-snapshots --db-snapshot-identifier "$SNAP" --query 'DBSnapshots[0].[DBSnapshotIdentifier,SnapshotCreateTime]' --output text

step "marker B (after snapshot: will be lost)"
sleep 1.5
echo "POST -> $(marker B)   at $(date -u +%H:%M:%SZ)"
db_admin '{"command":"drill-markers"}' >/dev/null

step "restore: redeploy with the snapshot (RTO clock)"
T0=$(date +%s)
"$ROOT/scripts/deploy.sh" --snapshot "$SNAP" --skip-tests
RTO=$(( $(date +%s) - T0 ))

step "markers after restore"
db_admin '{"command":"drill-markers"}' "$LOG_DIR/restore-drill-markers-$TS.json" >/dev/null
jq -r '.result.markers[] | "\(.createdAt)  \(.text)"' "$LOG_DIR/restore-drill-markers-$TS.json"
A=$(jq "[.result.markers[] | select(.text == \"restore-drill marker A $TS\")] | length" "$LOG_DIR/restore-drill-markers-$TS.json")
B=$(jq "[.result.markers[] | select(.text == \"restore-drill marker B $TS\")] | length" "$LOG_DIR/restore-drill-markers-$TS.json")
echo "marker A present: $A (expected 1)   marker B present: $B (expected 0: written after the snapshot)"
echo "RTO (restore + redeploy until smoke test passed): $RTO s"

finish
echo "RESTORE DRILL DONE (snapshot $SNAP)"
