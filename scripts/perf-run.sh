#!/usr/bin/env bash
# One V6 measurement stage: warm-up, then N timed k6 runs per scenario, then Logs Insights and RDS
# metrics for the same window. Everything goes to evidence/v6/<label>/ with the configuration
# (git SHA, memory, cache TTL, package size), so before/after stages can be compared fairly.
#
#   scripts/perf-run.sh <label> [--rate 10] [--duration 2m] [--runs 3] [--scripts "graduation public"]
#   e.g. scripts/perf-run.sh baseline        (after: deploy.sh --build tsc --cache-ttl 0 --memory 512)
#
# Needs k6 (see perf/README.md), the imported dataset (scripts/import-csv.sh) and test users.
set -euo pipefail
source "$(dirname "$0")/lib.sh"

LABEL=${1:?usage: perf-run.sh <label> [options]}; shift
RATE=10 DURATION=2m RUNS=3 SCRIPTS="graduation public"
while [[ $# -gt 0 ]]; do
  case $1 in
    --rate) RATE=$2; shift 2 ;;
    --duration) DURATION=$2; shift 2 ;;
    --runs) RUNS=$2; shift 2 ;;
    --scripts) SCRIPTS=$2; shift 2 ;;
    *) die "unknown option $1" ;;
  esac
done
K6=$(command -v k6 || echo "$HOME/bin/k6")
[[ -x "$K6" ]] || die "k6 not found (see perf/README.md)"
[[ -s "$ROOT/perf/data/student-codes.txt" ]] || die "run scripts/import-csv.sh --k6-codes perf/data/load-students-*.csv first"

start_log "v6/$LABEL" perf
OUT=$LOG_DIR
API=$(stack_output "$APP_STACK" ApiUrl)
FN=$(stack_output "$APP_STACK" ApiFunctionName)
DB_ID=$(stack_output "$DATA_STACK" DbInstanceId)

step "configuration"
jq -n --arg label "$LABEL" --arg git "$(git -C "$ROOT" rev-parse --short HEAD)" --arg rate "$RATE" --arg duration "$DURATION" \
  --arg runs "$RUNS" --argjson fn "$(aws lambda get-function-configuration --function-name "$FN" --query '{memoryMb: MemorySize, codeSizeBytes: CodeSize, runtime: Runtime, architectures: Architectures}')" \
  --arg cache "$(current_param "$APP_STACK" CacheTtlSeconds 300)" \
  --arg throttle "$(current_param "$APP_STACK" ThrottleRate 20)" \
  --arg students "$(wc -l < "$ROOT/perf/data/student-codes.txt")" \
  '{label: $label, git: $git, rateRps: $rate, duration: $duration, runs: $runs, lambda: $fn, cacheTtlSeconds: $cache, throttleRps: $throttle, datasetStudents: $students}' \
  | tee "$OUT/config.json"

step "tokens (60-minute lifetime; fetched fresh for this stage)"
STAFF_TOKEN=$("$ROOT/scripts/get-token.sh" staff@example.ac.th)
STUDENT_TOKEN=$("$ROOT/scripts/get-token.sh" s6609650016@student.example.ac.th)
export STAFF_TOKEN STUDENT_TOKEN

run_k6() {   # run_k6 <script> <duration> <summary-file>
  "$K6" run --quiet -e API_URL="$API" -e STAFF_TOKEN="$STAFF_TOKEN" -e STUDENT_TOKEN="$STUDENT_TOKEN" \
    -e CODES_FILE="$ROOT/perf/data/student-codes.txt" -e RATE="$RATE" -e DURATION="$2" \
    --summary-export "$3" "$ROOT/perf/k6/$1.js" >/dev/null 2>&1 || true   # threshold failures still write a summary
}

WINDOW_START=$(date +%s)
for s in $SCRIPTS; do
  step "$s: warm-up 1m (not counted)"
  run_k6 "$s" 1m "$OUT/$s-warmup.json"
  for i in $(seq 1 "$RUNS"); do
    step "$s: run $i/$RUNS ($RATE req/s for $DURATION)"
    run_k6 "$s" "$DURATION" "$OUT/$s-run$i.json"
    jq -r --arg s "$s" --arg i "$i" '.metrics as $m
      | ($m["http_req_duration{expected_response:true}"] // {}) as $d
      | "\($s) run \($i): reqs=\($m.http_reqs.count) rps=\($m.http_reqs.rate|floor) ok-p50=\($d.med|floor)ms ok-p95=\($d["p(95)"]|floor)ms ok-p99=\($d["p(99)"]|floor)ms failed=\(($m.http_req_failed.value*100)|floor)%"' \
      "$OUT/$s-run$i.json"
  done
done
WINDOW_END=$(date +%s)

step "median of runs (successful requests only)"
for s in $SCRIPTS; do
  for stat in med "p(95)" "p(99)"; do
    v=$(for i in $(seq 1 "$RUNS"); do jq -r --arg k "$stat" '.metrics["http_req_duration{expected_response:true}"][$k]' "$OUT/$s-run$i.json"; done | sort -g | awk '{a[NR]=$1} END {print a[int((NR+1)/2)]}')
    printf '%-11s %-6s %8.1f ms\n' "$s" "$stat" "$v"
  done
done | tee "$OUT/median.txt"

step "Logs Insights (Lambda report + application log) for the measured window"
sleep 30   # let log delivery catch up
insights_query "/aws/lambda/$APP_STACK-api" "$ROOT/perf/queries/lambda-report.txt" "$WINDOW_START" "$WINDOW_END" "$OUT/insights-lambda-report.json"
insights_query "/aws/lambda/$APP_STACK-api" "$ROOT/perf/queries/app-requests.txt" "$WINDOW_START" "$WINDOW_END" "$OUT/insights-app-requests.json"

step "RDS metrics for the window"
for metric in CPUUtilization DatabaseConnections CPUCreditBalance; do
  aws cloudwatch get-metric-statistics --namespace AWS/RDS --metric-name "$metric" \
    --dimensions Name=DBInstanceIdentifier,Value="$DB_ID" --statistics Average Maximum --period 60 \
    --start-time "$(date -u -d "@$WINDOW_START" +%Y-%m-%dT%H:%M:%SZ)" --end-time "$(date -u -d "@$WINDOW_END" +%Y-%m-%dT%H:%M:%SZ)" \
    > "$OUT/rds-$metric.json"
  jq -r --arg m "$metric" '[.Datapoints[].Maximum] | "\($m): max=\(max // "n/a")"' "$OUT/rds-$metric.json"
done

finish
echo "PERF RUN OK -> evidence/v6/$LABEL/"
