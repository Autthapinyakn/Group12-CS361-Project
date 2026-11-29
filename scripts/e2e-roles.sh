#!/usr/bin/env bash
# End-to-end access-control matrix against the deployed API: every route group x 5 roles, plus a
# forged token. Results (PASS/FAIL per cell) go to evidence/v7/e2e-roles-<ts>.log; exit code is the
# number of failures. Needs the sample registrar data (deploy.sh --seed-sample or an import) and
# the test users from scripts/users.local.csv (scripts/seed-users.sh).
#
#   scripts/e2e-roles.sh
set -euo pipefail
source "$(dirname "$0")/lib.sh"
start_log v7 e2e-roles

API=$(stack_output "$APP_STACK" ApiUrl)
echo "api: $API   git: $(git -C "$ROOT" rev-parse --short HEAD)"

# Test identities (example domains, synthetic data). The instructor advises 6609650017 but not 6609650011.
STUDENT=s6609650016@student.example.ac.th
INSTRUCTOR=advisor.b@example.ac.th
STAFF=staff@example.ac.th
COORD=coordinator@example.ac.th

step "get ID tokens"
declare -A TOKEN
TOKEN[guest]=""
TOKEN[student]=$("$ROOT/scripts/get-token.sh" "$STUDENT")
TOKEN[instructor]=$("$ROOT/scripts/get-token.sh" "$INSTRUCTOR")
TOKEN[staff]=$("$ROOT/scripts/get-token.sh" "$STAFF")
TOKEN[coordinator]=$("$ROOT/scripts/get-token.sh" "$COORD")
TOKEN[forged]="eyJhbGciOiJub25lIn0.eyJzdWIiOiJ4IiwiY29nbml0bzpncm91cHMiOlsic3RhZmYiXX0.x"
echo "tokens ok (not printed)"

FAILS=0
ROLES=(guest student instructor staff coordinator forged)
# check <label> <method> <path> <body or -> <expected status per role, in ROLES order>
check() {
  local label=$1 method=$2 path=$3 body=$4; shift 4
  local i=0 line="" role expected got args
  for role in "${ROLES[@]}"; do
    expected=${1:?}; shift
    args=(-s -o /dev/null -w '%{http_code}' --max-time 20 -X "$method")
    [[ -n "${TOKEN[$role]}" ]] && args+=(-H "Authorization: Bearer ${TOKEN[$role]}")
    [[ "$body" != "-" ]] && args+=(-H 'Content-Type: application/json' --data "$body")
    got=$(curl "${args[@]}" "$API$path" || echo 000)
    # POST routes have a 1 request/s route throttle; stay under it so the matrix never sees 429.
    if [[ $method == POST ]]; then sleep 1.2; fi
    if [[ "$got" == "$expected" ]]; then line+=$(printf ' %-11s' "$got"); else line+=$(printf ' %-11s' "$got!=$expected"); FAILS=$((FAILS + 1)); fi
    i=$((i + 1))
  done
  printf '%-44s%s\n' "$label" "$line"
}

step "access matrix (status per role; 'got!=expected' marks a failure)"
printf '%-44s' "route"; for r in "${ROLES[@]}"; do printf ' %-11s' "$r"; done; echo
#                                                                    guest student instr staff coord forged
check "GET /health"                          GET /health - 200 200 200 200 200 200
check "GET /curricula"                       GET /curricula - 200 200 200 200 200 200
check "GET /curriculum/applied-cs/requirements" GET /curriculum/applied-cs/requirements - 200 200 200 200 200 200
check "GET /qa/search"                       GET "/qa/search?q=%E0%B8%AB%E0%B8%99%E0%B9%88%E0%B8%A7%E0%B8%A2%E0%B8%81%E0%B8%B4%E0%B8%95" - 200 200 200 200 200 200
check "GET /me"                              GET /me - 401 200 200 200 200 401
check "GET /graduation/me"                   GET /graduation/me - 401 200 403 403 403 401
check "GET /graduation/students"             GET /graduation/students - 401 403 200 200 403 401
check "GET /graduation/students/6609650017 (advisee)" GET /graduation/students/6609650017 - 401 403 200 200 403 401
check "GET /graduation/students/6609650011 (other)"   GET /graduation/students/6609650011 - 401 403 403 200 403 401
check "GET /registrar/imports"               GET /registrar/imports - 401 403 403 200 403 401
check "POST /registrar/imports (empty body)" POST /registrar/imports '{}' 401 403 403 400 403 401
check "GET /audit/curriculum-changes"        GET /audit/curriculum-changes - 401 403 403 200 200 401
check "PUT /curriculum/applied-cs/entries (invalid)" PUT /curriculum/applied-cs/entries '{}' 401 403 403 403 400 401
if curl -s -o /dev/null -w '%{http_code}' "$API/stats/summary" | grep -qv 404; then
  check "GET /stats/summary (FR9)"           GET /stats/summary - 401 403 403 200 200 401
fi

finish
echo "failures: $FAILS"
[[ $FAILS == 0 ]] && echo "E2E ROLES OK"
exit "$FAILS"
