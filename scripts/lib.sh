# Shared helpers for the deployment scripts. Sourced, not executed.
# Never enable `set -x` in these scripts: the resolved secrets would end up in the evidence logs.

ROOT=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
export AWS_REGION=${AWS_REGION:-us-east-1}
export AWS_DEFAULT_REGION=$AWS_REGION
export AWS_PAGER=""
export npm_config_cache=${npm_config_cache:-/tmp/npm-cache}   # CloudShell home is only 1 GB
DATA_STACK=${DATA_STACK:-g12-data}
APP_STACK=${APP_STACK:-g12-app}
TS=$(date -u +%Y%m%dT%H%M%SZ)

# Start logging everything to evidence/<dir>/<name>-<timestamp>.log as well as the terminal.
start_log() {   # start_log <evidence-subdir> <name>
  LOG_DIR="$ROOT/evidence/$1"
  mkdir -p "$LOG_DIR"
  LOG_FILE="$LOG_DIR/$2-$TS.log"
  exec > >(tee -a "$LOG_FILE") 2>&1
  echo "log: ${LOG_FILE#"$ROOT"/}"
}

SCRIPT_START=$(date +%s)
STEP_START=$SCRIPT_START
step() {
  local now; now=$(date +%s)
  if [[ -n "${STEP_NAME:-}" ]]; then echo "   done: $STEP_NAME ($((now - STEP_START)) s)"; fi
  STEP_NAME="$*"; STEP_START=$now
  echo; echo "== [$(date -u +%H:%M:%SZ)] $*"
}
finish() {
  step "finished"
  echo "TOTAL: $(( $(date +%s) - SCRIPT_START )) s"
}

die() { echo "ERROR: $*" >&2; exit 1; }

stack_output() {   # stack_output <stack> <OutputKey>
  aws cloudformation describe-stacks --stack-name "$1" \
    --query "Stacks[0].Outputs[?OutputKey=='$2'].OutputValue" --output text
}

stack_exists() {
  aws cloudformation describe-stacks --stack-name "$1" >/dev/null 2>&1
}

stack_param() {   # stack_param <stack> <ParameterKey>
  aws cloudformation describe-stacks --stack-name "$1" \
    --query "Stacks[0].Parameters[?ParameterKey=='$2'].ParameterValue" --output text 2>/dev/null
}

# A parameter's current value on an existing stack, or a default (first deploy). Keeps re-deploys
# from silently resetting values such as memory size or the alert email.
current_param() {   # current_param <stack> <ParameterKey> <default>
  local v
  v=$(stack_param "$1" "$2" || true)
  if [[ -z "$v" || "$v" == "None" ]]; then echo "$3"; else echo "$v"; fi
}

# Invoke the db-admin Lambda; prints its JSON result and fails unless it returned "ok": true.
db_admin() {   # db_admin '<json payload>' [output-file]
  local fn out
  fn=$(stack_output "$APP_STACK" DbAdminFunctionName)
  out=${2:-$(mktemp)}
  aws lambda invoke --function-name "$fn" --cli-binary-format raw-in-base64-out \
    --cli-read-timeout 320 --payload "$1" "$out" >/dev/null
  cat "$out"; echo
  [[ "$(jq -r '.ok' "$out")" == "true" ]] || die "db-admin $1 failed"
}

# Expect an HTTP status from a URL; prints PASS/FAIL and returns non-zero on mismatch.
expect_status() {   # expect_status <expected> <label> <curl args...>
  local expected=$1 label=$2; shift 2
  local got
  got=$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 "$@" || echo "000")
  if [[ "$got" == "$expected" ]]; then echo "PASS  $label -> $got"; else echo "FAIL  $label -> $got (expected $expected)"; return 1; fi
}

# users.local.csv: email,groups(;-separated),password  (gitignored; see scripts/users.example.csv)
USERS_FILE=${USERS_FILE:-$ROOT/scripts/users.local.csv}
user_field() {   # user_field <email> <column 1..3>
  awk -F, -v e="$1" -v c="$2" 'NR>1 && $1==e {print $c}' "$USERS_FILE"
}

# Run a CloudWatch Logs Insights query file (lines starting with # are comments) over a time window
# and write the results as JSON.
insights_query() {   # insights_query <log-group> <query-file> <start-epoch> <end-epoch> <out.json>
  local q id status
  q=$(grep -v '^#' "$2")
  id=$(aws logs start-query --log-group-name "$1" --start-time "$3" --end-time "$4" --query-string "$q" --query queryId --output text)
  for _ in $(seq 1 60); do
    status=$(aws logs get-query-results --query-id "$id" --query status --output text)
    [[ $status == Complete || $status == Failed || $status == Cancelled ]] && break
    sleep 2
  done
  aws logs get-query-results --query-id "$id" > "$5"
  jq -r '.results[] | map("\(.field)=\(.value)") | join("  ")' "$5"
}
