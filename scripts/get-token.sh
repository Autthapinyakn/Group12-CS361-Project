#!/usr/bin/env bash
# Print a Cognito ID token for a test user (from scripts/users.local.csv), for curl and k6.
# Uses the separate perf client (ADMIN_USER_PASSWORD_AUTH) with the lab's admin credentials, so the
# public browser client never allows password sign-in. Tokens expire after 60 minutes.
#
#   TOKEN=$(scripts/get-token.sh staff@example.ac.th)
set -euo pipefail
source "$(dirname "$0")/lib.sh"

EMAIL=${1:?usage: get-token.sh <email>}
PASSWORD=$(user_field "$EMAIL" 3)
[[ -n "$PASSWORD" ]] || die "no password for $EMAIL in $USERS_FILE"
aws cognito-idp admin-initiate-auth \
  --user-pool-id "$(stack_output "$APP_STACK" UserPoolId)" \
  --client-id "$(stack_output "$APP_STACK" PerfClientId)" \
  --auth-flow ADMIN_USER_PASSWORD_AUTH \
  --auth-parameters USERNAME="$EMAIL",PASSWORD="$PASSWORD" \
  --query AuthenticationResult.IdToken --output text
