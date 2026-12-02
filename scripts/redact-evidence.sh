#!/usr/bin/env bash
# Find (and optionally remove) account and personal identifiers in the evidence logs before they are
# committed or shown in the report. Runs locally or in CloudShell; needs no AWS credentials.
#
#   scripts/redact-evidence.sh            # check only: list what would change, exit 1 if anything
#   scripts/redact-evidence.sh --apply    # rewrite the text files in place (keep a zip of the originals)
#   scripts/redact-evidence.sh --check evidence/v7
#
# Replaced in text files (.log .json .env .txt .out .csv .md):
#   AWS account IDs (every occurrence of an ID seen in an ARN or "account: ")  -> <ACCOUNT_ID>
#   STS session names (they hold the student ID and name)  assumed-role/<role>/<SESSION>
#   e-mail addresses except the synthetic test domains (example.ac.th, example.com) and AWS senders -> <EMAIL>
#   Cognito user pool IDs                                                       -> <USER_POOL_ID>
# Screenshots cannot be checked by this script: they are listed so they can be reviewed (blur the
# account ID, e-mail address and name by hand).
set -euo pipefail
MODE=check
if [[ ${1:-} == --apply || ${1:-} == --check ]]; then [[ $1 == --apply ]] && MODE=apply; shift; fi
ROOT=$(cd "$(dirname "$0")/.." && pwd)
DIR=${1:-$ROOT/evidence}
[[ -d $DIR ]] || { echo "no directory $DIR" >&2; exit 2; }

mapfile -t FILES < <(find "$DIR" -type f \( -name '*.log' -o -name '*.json' -o -name '*.env' -o -name '*.txt' \
  -o -name '*.out' -o -name '*.csv' -o -name '*.md' \) | sort)

# Account IDs are learned from ARNs and "account: NNN" lines, then replaced everywhere they appear
# (a bare 12-digit pattern would also hit snapshot names such as g12-drill-202612010846).
ACCOUNTS=$(cat "${FILES[@]}" 2>/dev/null | grep -oE 'arn:aws:[a-z0-9-]*:[a-z0-9-]*:[0-9]{12}:|account: [0-9]{12}|"Account": "[0-9]{12}"' \
  | grep -oE '[0-9]{12}' | sort -u | paste -sd'|' -) || true   # none left (already redacted) is fine

export ACCOUNTS
PERL_SUB='
  s/(?<![0-9])(?:$ENV{ACCOUNTS})(?![0-9])/<ACCOUNT_ID>/g if length $ENV{ACCOUNTS};
  s{(assumed-role/[^/\s"\x27\\,]+/)[^\s"\x27\\,]+}{$1<SESSION>}g;
  s{\b[A-Za-z0-9._%+-]+@(?![A-Za-z0-9.-]*\b(?:example\.ac\.th|example\.com|amazonaws\.com|amazon\.com)\b)[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b}{<EMAIL>}g;
  s/\b[a-z]{2}-[a-z]+-[0-9]_[A-Za-z0-9]{9}\b/<USER_POOL_ID>/g;
'

FOUND=0
if [[ $MODE == apply && ${#FILES[@]} -gt 0 ]]; then
  # Keep the originals before rewriting; the archive is gitignored and must not be committed.
  BACKUP=$ROOT/evidence-originals-$(date -u +%Y%m%dT%H%M%SZ).tar.gz
  tar -czf "$BACKUP" -C "$ROOT" "${FILES[@]#"$ROOT"/}"
  echo "originals saved to ${BACKUP#"$ROOT"/}"
fi
for f in "${FILES[@]}"; do
  n=$(perl -ne "my \$o=\$_; $PERL_SUB; \$c++ if \$_ ne \$o; END { print \$c+0 }" "$f")
  [[ $n == 0 ]] && continue
  FOUND=$((FOUND + 1))
  echo "${f#"$ROOT"/}: $n line(s)"
  if [[ $MODE == apply ]]; then perl -pi -e "$PERL_SUB" "$f"; fi
done

echo
echo "screenshots to review by hand:"
find "$DIR" -type f \( -iname '*.png' -o -iname '*.jpg' -o -iname '*.jpeg' \) | sort | sed "s|^$ROOT/|  |"
echo
if [[ $MODE == apply ]]; then
  echo "redacted $FOUND file(s); run again without --apply to confirm nothing is left"
elif [[ $FOUND -gt 0 ]]; then
  echo "$FOUND file(s) contain identifiers; run with --apply to redact them"
  exit 1
else
  echo "no identifiers found in text files"
fi
