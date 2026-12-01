#!/usr/bin/env bash
# Build and deploy the whole system from AWS CloudShell (us-east-1, Learner Lab credentials).
#
#   scripts/deploy.sh [options]
#     --alert-email EMAIL   SNS alarm recipient (first deploy; confirm the subscription mail)
#     --memory MB           api Lambda memory (256|512|1024|1769, default: keep current or 512)
#     --build tsc|esbuild   package style (default esbuild, the V6 choice; tsc = the V5/V6 baseline zip)
#     --nonce VALUE         change to force new Lambda execution environments (V6 cold starts)
#     --cache-ttl SECONDS   Lambda reference-data cache + public Cache-Control (0 = off; default keep or 300)
#     --seed-sample         import db/sample-registrar/registrar_2569-1.csv after migrating
#     --snapshot ID         restore drill: rebuild the database from this RDS snapshot
#     --skip-tests          skip unit tests (only when re-running after a successful deploy)
#
# Steps: preflight -> build -> data stack -> app stack -> migrate -> frontend config + upload ->
# smoke test -> stack events. Everything is logged to evidence/v5/deploy-<timestamp>.log with the
# duration of each step. Safe to re-run: unchanged stacks are skipped ("No changes to deploy").
set -euo pipefail
source "$(dirname "$0")/lib.sh"

ALERT_EMAIL="" MEMORY="" BUILD=esbuild NONCE="" CACHE_TTL="" SEED=0 SNAPSHOT="" SKIP_TESTS=0
while [[ $# -gt 0 ]]; do
  case $1 in
    --alert-email) ALERT_EMAIL=$2; shift 2 ;;
    --memory) MEMORY=$2; shift 2 ;;
    --build) BUILD=$2; shift 2 ;;
    --nonce) NONCE=$2; shift 2 ;;
    --cache-ttl) CACHE_TTL=$2; shift 2 ;;
    --seed-sample) SEED=1; shift ;;
    --snapshot) SNAPSHOT=$2; shift 2 ;;
    --skip-tests) SKIP_TESTS=1; shift ;;
    *) die "unknown option $1" ;;
  esac
done
[[ $BUILD == tsc || $BUILD == esbuild ]] || die "--build must be tsc or esbuild"

start_log v5 deploy

step "preflight"
ACCOUNT=$(aws sts get-caller-identity --query Account --output text) || die "no AWS credentials (start the lab, open CloudShell)"
echo "account: $ACCOUNT   region: $AWS_REGION"
for tool in aws sam node npm zip jq curl git; do command -v "$tool" >/dev/null || die "$tool not found"; done
echo "sam: $(sam --version)   node: $(node --version)"
GIT_SHA=$(git -C "$ROOT" rev-parse --short HEAD)
GIT_DIRTY=$([[ -n "$(git -C "$ROOT" status --porcelain -- backend infra frontend db)" ]] && echo "+dirty" || true)
echo "git: $GIT_SHA$GIT_DIRTY ($(git -C "$ROOT" rev-parse --abbrev-ref HEAD))   build: $BUILD"

step "build backend ($BUILD)"
cd "$ROOT/backend"
npm ci --no-audit --no-fund
if [[ $SKIP_TESTS == 0 ]]; then npm test; fi
if [[ $BUILD == esbuild ]]; then npm run package -- --bundle; else npm run package; fi
ls -l lambda.zip
cd "$ROOT"

step "network lookup (default VPC)"
VPC_ID=$(aws ec2 describe-vpcs --filters Name=isDefault,Values=true --query 'Vpcs[0].VpcId' --output text)
[[ $VPC_ID == vpc-* ]] || die "no default VPC"
# Lambda cannot attach to subnets in AZ ID use1-az3, and the same subnets are shared by RDS and Lambda.
SUBNETS=$(aws ec2 describe-subnets --filters Name=vpc-id,Values="$VPC_ID" Name=default-for-az,Values=true \
  --query "Subnets[?AvailabilityZoneId!='use1-az3'].SubnetId" --output text | tr '\t' ',' )
[[ $(tr ',' '\n' <<<"$SUBNETS" | wc -l) -ge 2 ]] || die "need at least two default subnets"
echo "vpc: $VPC_ID   subnets: $SUBNETS"

step "data stack ($DATA_STACK)"
# Never change the engine version of an existing database by accident: reuse the stack's value.
ENGINE=$(current_param "$DATA_STACK" EngineVersion "")
if [[ -z "$ENGINE" ]]; then
  ENGINE=$(aws rds describe-db-engine-versions --engine postgres \
    --query "DBEngineVersions[?starts_with(EngineVersion, '16.')].EngineVersion" --output text | tr '\t' '\n' | sort -V | tail -1)
fi
[[ -n "$SNAPSHOT" ]] || SNAPSHOT=$(current_param "$DATA_STACK" SnapshotIdentifier "")
echo "engine: postgres $ENGINE   snapshot: ${SNAPSHOT:-<none>}"
# sam deploy rejects "Key=" with an empty value, so optional parameters are passed only when set
# (an existing stack then keeps its previous value).
DATA_PARAMS=(VpcId="$VPC_ID" SubnetIds="$SUBNETS" EngineVersion="$ENGINE")
if [[ -n "$SNAPSHOT" ]]; then DATA_PARAMS+=(SnapshotIdentifier="$SNAPSHOT"); fi
sam deploy --template-file infra/data.yaml --stack-name "$DATA_STACK" --resolve-s3 \
  --no-confirm-changeset --no-fail-on-empty-changeset \
  --parameter-overrides "${DATA_PARAMS[@]}"
DB_ENDPOINT=$(stack_output "$DATA_STACK" DbEndpoint)
echo "database: $DB_ENDPOINT (private)"

step "app stack ($APP_STACK)"
[[ -n "$MEMORY" ]] || MEMORY=$(current_param "$APP_STACK" MemorySize 512)
[[ -n "$NONCE" ]] || NONCE=$(current_param "$APP_STACK" Nonce 0)
[[ -n "$CACHE_TTL" ]] || CACHE_TTL=$(current_param "$APP_STACK" CacheTtlSeconds 300)
[[ -n "$ALERT_EMAIL" ]] || ALERT_EMAIL=$(current_param "$APP_STACK" AlertEmail "")
echo "memory: $MEMORY MB   cache ttl: $CACHE_TTL s   nonce: $NONCE   alerts: ${ALERT_EMAIL:+set}"
APP_PARAMS=(
  DbEndpoint="$DB_ENDPOINT"
  DbSecretArn="$(stack_output "$DATA_STACK" DbSecretArn)"
  AppDbSecretArn="$(stack_output "$DATA_STACK" AppDbSecretArn)"
  DbInstanceId="$(stack_output "$DATA_STACK" DbInstanceId)"
  LambdaSecurityGroupId="$(stack_output "$DATA_STACK" LambdaSecurityGroupId)"
  SubnetIds="$SUBNETS" MemorySize="$MEMORY" Nonce="$NONCE" CacheTtlSeconds="$CACHE_TTL"
)
if [[ -n "$ALERT_EMAIL" ]]; then APP_PARAMS+=(AlertEmail="$ALERT_EMAIL"); fi
sam deploy --template-file infra/app.yaml --stack-name "$APP_STACK" --resolve-s3 \
  --capabilities CAPABILITY_AUTO_EXPAND --no-confirm-changeset --no-fail-on-empty-changeset \
  --parameter-overrides "${APP_PARAMS[@]}"

API_URL=$(stack_output "$APP_STACK" ApiUrl)
SITE_URL=$(stack_output "$APP_STACK" SiteUrl)
BUCKET=$(stack_output "$APP_STACK" SiteBucketName)

step "database migrations (db-admin, inside the VPC)"
db_admin '{"command":"migrate"}'
# The api function connects as the least-privilege app_api role (migration 0007); give it its password.
db_admin '{"command":"set-app-password"}'
db_admin '{"command":"status"}' "$LOG_DIR/db-status-$TS.json" >/dev/null
jq '{applied: [.result.applied[] | "\(.version) \(.name)"], pending: .result.pending, historyOk: .result.historyOk, forceSsl: .result.forceSsl, tls: .result.connectionUsesTls}' "$LOG_DIR/db-status-$TS.json"
if [[ $SEED == 1 ]]; then db_admin '{"command":"seed-sample"}'; fi

step "frontend: generate config.js and upload"
STAGE=$(mktemp -d)
cp -r "$ROOT/frontend/." "$STAGE/"
cat > "$STAGE/config.js" <<EOF
// Generated by scripts/deploy.sh from CloudFormation outputs ($APP_STACK, git $GIT_SHA$GIT_DIRTY, $TS).
// Do not edit on the server; edit frontend/config.js only for the localhost settings.
const isLocal = ['localhost', '127.0.0.1'].includes(window.location.hostname);
const basePath = window.location.pathname.replace(/[^/]*\$/, '');

export const CONFIG = isLocal
  ? {
      apiBaseUrl: \`\${window.location.origin}/api\`,
      authMode: 'dev',
    }
  : {
      apiBaseUrl: '$API_URL',
      authMode: 'cognito',
      cognito: {
        domain: '$(stack_output "$APP_STACK" CognitoDomain)',
        clientId: '$(stack_output "$APP_STACK" WebClientId)',
        scopes: ['openid', 'email', 'profile'],
        redirectUri: \`\${window.location.origin}\${basePath}login.html\`,
        logoutUri: \`\${window.location.origin}\${basePath}login.html\`,
      },
    };
EOF
node --input-type=module --check < "$STAGE/config.js"
aws s3 sync "$STAGE" "s3://$BUCKET" --delete --cache-control "no-cache" --exclude ".DS_Store"
rm -rf "$STAGE"

step "smoke test"
FAILS=0
expect_status 200 "GET /health" "$API_URL/health" || FAILS=$((FAILS + 1))
curl -s --max-time 20 "$API_URL/health"; echo
expect_status 200 "GET /curricula (public)" "$API_URL/curricula" || FAILS=$((FAILS + 1))
expect_status 200 "GET /curriculum/applied-cs/requirements (public)" "$API_URL/curriculum/applied-cs/requirements" || FAILS=$((FAILS + 1))
expect_status 401 "GET /graduation/me without token (JWT authorizer)" "$API_URL/graduation/me" || FAILS=$((FAILS + 1))
expect_status 200 "site index.html over HTTPS" "$SITE_URL" || FAILS=$((FAILS + 1))
curl -s --max-time 20 "${SITE_URL%index.html}config.js" | grep -q "$API_URL" && echo "PASS  config.js points at $API_URL" || { echo "FAIL  config.js"; FAILS=$((FAILS + 1)); }

step "save stack events"
for s in "$DATA_STACK" "$APP_STACK"; do
  aws cloudformation describe-stack-events --stack-name "$s" --max-items 200 > "$LOG_DIR/stack-events-$s-$TS.json"
done

cat > "$LOG_DIR/outputs-$TS.env" <<EOF
GIT_SHA=$GIT_SHA$GIT_DIRTY
BUILD=$BUILD
MEMORY_MB=$MEMORY
CACHE_TTL_SECONDS=$CACHE_TTL
SITE_URL=$SITE_URL
API_URL=$API_URL
USER_POOL_ID=$(stack_output "$APP_STACK" UserPoolId)
API_FUNCTION=$(stack_output "$APP_STACK" ApiFunctionName)
DB_ENGINE=postgres $ENGINE
EOF

finish
echo "site: $SITE_URL"
echo "api:  $API_URL"
[[ $FAILS == 0 ]] || die "$FAILS smoke check(s) failed"
echo "DEPLOY OK"
