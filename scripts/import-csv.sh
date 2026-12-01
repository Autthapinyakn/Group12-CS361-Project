#!/usr/bin/env bash
# Import registrar CSV files through the API as the staff test user (the real FR6 path), timing
# each upload.
#
#   python db/sample-registrar/generate_samples.py --students 1000 --out perf/data
#   scripts/import-csv.sh --k6-codes perf/data/load-students-*.csv   # V6 dataset + k6 student list
#   scripts/import-csv.sh some-file.csv                              # any other import
#
# --k6-codes (re)writes perf/data/student-codes.txt, the student list the k6 graduation scenario uses.
# Without it that file is left alone, so a one-off import cannot replace the load-test list.
set -euo pipefail
source "$(dirname "$0")/lib.sh"
K6_CODES=0
if [[ ${1:-} == --k6-codes ]]; then K6_CODES=1; shift; fi
[[ $# -gt 0 ]] || die "usage: import-csv.sh [--k6-codes] <file.csv>..."
start_log v6 import

API=$(stack_output "$APP_STACK" ApiUrl)
TOKEN=$("$ROOT/scripts/get-token.sh" staff@example.ac.th)
BODY=$(mktemp)
FAILS=0
for f in "$@"; do
  step "import $(basename "$f") ($(wc -l <"$f") lines, $(( $(stat -c %s "$f") / 1024 )) KB)"
  jq -n --rawfile csv "$f" --arg name "$(basename "$f")" \
    '{csv: $csv, asOfYear: 2569, asOfSemester: 1, fileName: $name}' > "$BODY"
  out=$(curl -s --max-time 35 -w '\n%{http_code} %{time_total}' -X POST "$API/registrar/imports" \
    -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' --data-binary "@$BODY")
  meta=$(tail -1 <<<"$out")
  json=$(sed '$d' <<<"$out")
  echo "http $meta"
  jq -c '{duplicate, status: .batch.status, students: .batch.studentsCount, accepted: .batch.acceptedRows, rejected: .batch.rejectedRows} // .' <<<"$json" || echo "$json"
  # 201 applied/partial, 409 duplicate, 422 rejected file (expected for registrar_broken.csv) are answers;
  # anything else (5xx, timeout) is a failure of the import path itself.
  [[ ${meta%% *} == 201 || ${meta%% *} == 409 || ${meta%% *} == 422 ]] || FAILS=$((FAILS + 1))
  sleep 1.5   # POST /registrar/imports has a 1 request/s route throttle
done
rm -f "$BODY"

if [[ $K6_CODES == 1 ]]; then
  step "student codes for the k6 graduation scenario"
  mkdir -p "$ROOT/perf/data"
  cut -d, -f1 "$@" | grep -E '^[0-9]{10}$' | sort -u > "$ROOT/perf/data/student-codes.txt"
  wc -l < "$ROOT/perf/data/student-codes.txt"
fi

finish
[[ $FAILS == 0 ]] || die "$FAILS import(s) failed"
echo "IMPORT OK"
