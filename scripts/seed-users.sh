#!/usr/bin/env bash
# Create (or update) Cognito test users from scripts/users.local.csv after a deploy or rebuild.
#
#   cp scripts/users.example.csv scripts/users.local.csv   # then set real passwords; never commit it
#   scripts/seed-users.sh
#
# CSV columns: email,groups,password   groups separated by ';' (e.g. "coordinator;instructor").
#   password set   -> permanent password, no email sent (test accounts on example domains)
#   password empty -> Cognito emails a temporary password (real testers with real addresses)
# The synthetic registrar data (db/sample-registrar) uses the example emails, so these accounts see
# the matching student records and advisees.
set -euo pipefail
source "$(dirname "$0")/lib.sh"

[[ -f "$USERS_FILE" ]] || die "missing $USERS_FILE (copy scripts/users.example.csv and set passwords)"
POOL=$(stack_output "$APP_STACK" UserPoolId)
echo "user pool: $POOL"

tail -n +2 "$USERS_FILE" | while IFS=, read -r email groups password; do
  [[ -z "$email" ]] && continue
  [[ "$password" == CHANGE-ME* ]] && die "set a real password for $email in $USERS_FILE"
  if aws cognito-idp admin-get-user --user-pool-id "$POOL" --username "$email" >/dev/null 2>&1; then
    echo "exists:  $email"
  else
    if [[ -n "$password" ]]; then
      aws cognito-idp admin-create-user --user-pool-id "$POOL" --username "$email" --message-action SUPPRESS \
        --user-attributes Name=email,Value="$email" Name=email_verified,Value=true >/dev/null
    else
      aws cognito-idp admin-create-user --user-pool-id "$POOL" --username "$email" --desired-delivery-mediums EMAIL \
        --user-attributes Name=email,Value="$email" Name=email_verified,Value=true >/dev/null
    fi
    echo "created: $email"
  fi
  if [[ -n "$password" ]]; then
    aws cognito-idp admin-set-user-password --user-pool-id "$POOL" --username "$email" --password "$password" --permanent
  fi
  IFS=';' read -ra gs <<<"$groups"
  for g in "${gs[@]}"; do
    aws cognito-idp admin-add-user-to-group --user-pool-id "$POOL" --username "$email" --group-name "$g"
  done
  echo "         groups: $groups"
done
echo "SEED USERS OK"
