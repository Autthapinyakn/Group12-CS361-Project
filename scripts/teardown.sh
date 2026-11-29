#!/usr/bin/env bash
# Delete the whole system (V5 rebuild rehearsal), timed and logged to evidence/v5/teardown-<ts>.log.
#
#   scripts/teardown.sh [--keep-data] [--yes]
#     --keep-data  delete only the app stack (site, Cognito, Lambdas, API); keep the database
#     --yes        do not ask for confirmation
#
# The data stack's RDS instance has DeletionPolicy: Snapshot, so deleting the stack leaves a final
# snapshot (listed at the end). Cognito users are deleted with the app stack; recreate them with
# scripts/seed-users.sh. Deleting the security groups waits until AWS releases the Lambda network
# interfaces, which often takes 20-40 minutes: that time is part of the measured teardown.
set -euo pipefail
source "$(dirname "$0")/lib.sh"

KEEP_DATA=0 YES=0
for a in "$@"; do
  case $a in
    --keep-data) KEEP_DATA=1 ;;
    --yes) YES=1 ;;
    *) die "unknown option $a" ;;
  esac
done

if [[ $YES == 0 ]]; then
  read -r -p "Delete $APP_STACK$([[ $KEEP_DATA == 0 ]] && echo " and $DATA_STACK") in $(aws sts get-caller-identity --query Account --output text)? Type the app stack name to confirm: " answer
  [[ "$answer" == "$APP_STACK" ]] || die "not confirmed"
fi

start_log v5 teardown

if stack_exists "$APP_STACK"; then
  step "empty the site bucket"
  BUCKET=$(stack_output "$APP_STACK" SiteBucketName)
  aws s3 rm "s3://$BUCKET" --recursive --quiet || true

  step "delete app stack ($APP_STACK)"
  aws cloudformation delete-stack --stack-name "$APP_STACK"
  aws cloudformation wait stack-delete-complete --stack-name "$APP_STACK"
else
  echo "$APP_STACK does not exist"
fi

if [[ $KEEP_DATA == 0 ]] && stack_exists "$DATA_STACK"; then
  step "delete data stack ($DATA_STACK; final RDS snapshot is kept)"
  DB_ID=$(stack_output "$DATA_STACK" DbInstanceId)
  aws cloudformation delete-stack --stack-name "$DATA_STACK"
  # The CLI waiter gives up after 1 hour; RDS + ENI release can take longer, so poll ourselves.
  while true; do
    st=$(aws cloudformation describe-stacks --stack-name "$DATA_STACK" --query 'Stacks[0].StackStatus' --output text 2>/dev/null || echo DELETE_COMPLETE)
    echo "  $(date -u +%H:%M:%SZ) $st"
    [[ $st == DELETE_COMPLETE ]] && break
    [[ $st == DELETE_FAILED ]] && die "data stack delete failed (see the CloudFormation console)"
    sleep 60
  done
  step "final snapshots of $DB_ID"
  aws rds describe-db-snapshots --db-instance-identifier "$DB_ID" \
    --query 'DBSnapshots[].[DBSnapshotIdentifier,SnapshotCreateTime,Status]' --output table || true
fi

finish
echo "TEARDOWN OK"
