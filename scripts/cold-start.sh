#!/usr/bin/env bash
# Force N cold starts of the api function and measure them (V6). Each round changes the NONCE
# environment variable (new configuration = new execution environments), waits for the update,
# and sends one public request. Init and first-request durations come from Logs Insights.
#
#   scripts/cold-start.sh <label> [N=20]
#
# The environment JSON read here contains the resolved DATABASE_URL; it is kept in a private temp
# file and never printed. The next scripts/deploy.sh resets NONCE from the stack (drift is undone).
set -euo pipefail
source "$(dirname "$0")/lib.sh"

LABEL=${1:?usage: cold-start.sh <label> [N]}
N=${2:-20}
start_log "v6/$LABEL" cold-start
API=$(stack_output "$APP_STACK" ApiUrl)
FN=$(stack_output "$APP_STACK" ApiFunctionName)
aws lambda get-function-configuration --function-name "$FN" --query '{memoryMb: MemorySize, codeSizeBytes: CodeSize}' | tee "$LOG_DIR/cold-start-config.json"

umask 077
ENV_NOW=$(mktemp) ENV_NEXT=$(mktemp)
trap 'rm -f "$ENV_NOW" "$ENV_NEXT"' EXIT

START=$(date +%s)
for i in $(seq 1 "$N"); do
  aws lambda get-function-configuration --function-name "$FN" --query 'Environment' > "$ENV_NOW"
  jq --arg n "cold-$TS-$i" '.Variables.NONCE = $n' "$ENV_NOW" > "$ENV_NEXT"
  aws lambda update-function-configuration --function-name "$FN" --environment "file://$ENV_NEXT" >/dev/null
  aws lambda wait function-updated --function-name "$FN"
  res=$(curl -s -o /dev/null -w '%{http_code} %{time_total}' --max-time 30 "$API/curriculum/applied-cs/requirements")
  echo "round $i: http $res s (client-side, includes network)"
done
END=$(date +%s)

step "Logs Insights: cold-start invocations in this window"
sleep 30
QUERY=$(mktemp)
cat > "$QUERY" <<'EOF'
filter @type = "REPORT" and ispresent(@initDuration)
| stats count(*) as coldStarts, avg(@initDuration) as avgInitMs, pct(@initDuration, 50) as p50InitMs,
        pct(@initDuration, 95) as p95InitMs, avg(@duration) as avgFirstRequestMs, pct(@duration, 95) as p95FirstRequestMs
EOF
insights_query "/aws/lambda/$APP_STACK-api" "$QUERY" "$START" "$END" "$LOG_DIR/insights-cold-start.json"
rm -f "$QUERY"
finish
echo "COLD START OK -> evidence/v6/$LABEL/"
