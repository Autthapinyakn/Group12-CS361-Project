#!/usr/bin/env bash
# Failure test (V7, E23): stop the database and record how the system behaves and recovers.
#   1. /health 200 before;  2. stop RDS;  3. /health turns 503 (time recorded), public API reads fail;
#   4. the API 5xx alarm goes to ALARM (SNS email);  5. start RDS;  6. /health back to 200 (time).
# While the database is down, open courses.html in a browser: it should show the cached copy with the
# "แสดงข้อมูลที่บันทึกไว้ล่าสุด" banner - take a screenshot for the report. Takes ~20-30 minutes.
#
#   scripts/failure-rds-stop.sh
set -euo pipefail
source "$(dirname "$0")/lib.sh"
start_log v7 failure-rds-stop

API=$(stack_output "$APP_STACK" ApiUrl)
DB_ID=$(stack_output "$DATA_STACK" DbInstanceId)
ALARM=$(aws cloudwatch describe-alarms --alarm-name-prefix "$APP_STACK-Api5xxAlarm" --query 'MetricAlarms[0].AlarmName' --output text)
health() { curl -s -o /dev/null -w '%{http_code}' --max-time 15 "$API/health" || echo 000; }

step "before: system healthy"
echo "health: $(health)   alarm $ALARM: $(aws cloudwatch describe-alarms --alarm-names "$ALARM" --query 'MetricAlarms[0].StateValue' --output text)"

step "stop RDS ($DB_ID)"
T_STOP=$(date +%s)
aws rds stop-db-instance --db-instance-identifier "$DB_ID" >/dev/null
while [[ $(health) != 503 ]]; do sleep 15; done
echo "health 503 after $(( $(date +%s) - T_STOP )) s"

step "behaviour while the database is down"
expect_status 503 "GET /health reports degraded" "$API/health" || true
curl -s --max-time 15 "$API/health"; echo
echo "GET /curriculum/applied-cs -> $(curl -s -o /dev/null -w '%{http_code}' --max-time 15 "$API/curriculum/applied-cs")  (browser pages fall back to their cached copy)"

step "wait for the 5xx alarm (requests keep the metric above threshold)"
for _ in $(seq 1 40); do
  for _ in 1 2 3; do health >/dev/null; done
  state=$(aws cloudwatch describe-alarms --alarm-names "$ALARM" --query 'MetricAlarms[0].StateValue' --output text)
  echo "  $(date -u +%H:%M:%SZ) alarm: $state"
  [[ $state == ALARM ]] && break
  sleep 30
done
aws cloudwatch describe-alarm-history --alarm-name "$ALARM" --history-item-type StateUpdate --max-items 3 \
  --query 'AlarmHistoryItems[].[Timestamp,HistorySummary]' --output table

step "start RDS and wait for recovery"
# The alarm can fire while the instance is still "stopping", and start-db-instance only accepts
# "stopped" (there is no db-instance-stopped waiter), so poll until it is.
db_state() { aws rds describe-db-instances --db-instance-identifier "$DB_ID" --query 'DBInstances[0].DBInstanceStatus' --output text; }
while [[ $(db_state) != stopped ]]; do echo "  $(date -u +%H:%M:%SZ) rds: $(db_state)"; sleep 20; done
echo "rds stopped $(( $(date +%s) - T_STOP )) s after the stop request"
aws rds start-db-instance --db-instance-identifier "$DB_ID" >/dev/null
T_START=$(date +%s)
aws rds wait db-instance-available --db-instance-identifier "$DB_ID"
while [[ $(health) != 200 ]]; do sleep 10; done
echo "health 200 again $(( $(date +%s) - T_START )) s after start (total outage $(( $(date +%s) - T_STOP )) s)"

finish
echo "FAILURE TEST DONE (check the SNS email and keep the browser screenshot)"
