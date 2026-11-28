# Deploying V4 on AWS Academy Learner Lab

This guide deploys the V4 system by hand (console + AWS CloudShell). V5 replaces it with templates. Follow the steps in order; each ends with a check. Test locally first (`document/deploy/local-testing.md`) so that you only spend lab time on AWS-specific problems.

Target architecture: `document/v4/architecture-v4.md` §4.

```
Browser ──HTTPS──> S3 bucket (REST endpoint)          static site
   │  └─Hosted UI + PKCE──> Cognito user pool           sign-in, groups
   └─HTTPS + ID token──> API Gateway HTTP API ──> Lambda cs361-api (VPC) ──TLS──> RDS PostgreSQL
                         (JWT authorizer)                │
                                                         └─> CloudWatch alarms ──> SNS email
```

## 0. Learner Lab rules that affect every step

| Rule | What to do |
|---|---|
| Region | Use **us-east-1** for everything |
| IAM | You cannot create roles. Every "execution role" field → **LabRole** (`arn:aws:iam::<account>:role/LabRole`) |
| Session | 4 hours; credentials change each session. Start the lab, wait for the green dot, then open the console |
| Billing | **RDS keeps running and billing after "End Lab"**. Stop it when you finish (§12). Spending shows up with up to 8 h delay |
| Budget | $50. If it runs out the account is wiped, so keep a `pg_dump` outside AWS (§12) |
| Not available | CloudFront, Multi-AZ RDS, RDS Enhanced Monitoring, Cognito SMS/MFA (needs a role), EventBridge Scheduler (needs a role; use EventBridge rules) |
| Stopped RDS | Restarts automatically after 7 days. Stop it again if needed |

Values you will collect (keep them in a private note, **not** in git):

| Name | Example | From step |
|---|---|---|
| `ACCOUNT_ID` | `123456789012` | 1 |
| `BUCKET` | `group12-cs361-v1-2026` | 2 |
| `SITE_ORIGIN` | `https://group12-cs361-v1-2026.s3.us-east-1.amazonaws.com` | 2 |
| `DB_ENDPOINT`, `DB_PASSWORD` | `cs361-db.xxxx.us-east-1.rds.amazonaws.com` | 3 |
| `LAMBDA_ARN` | `arn:aws:lambda:us-east-1:…:function:cs361-api` | 6 |
| `POOL_ID`, `CLIENT_ID`, `COGNITO_DOMAIN` | `us-east-1_AbCdEf`, `4abc…`, `cs361-group12.auth.us-east-1.amazoncognito.com` | 7 |
| `API_URL` | `https://abc123.execute-api.us-east-1.amazonaws.com` | 8 |

## 1. Inventory what already exists (V1–V3)

Open **CloudShell** (terminal icon in the console's top bar). It already has the AWS CLI, Node.js and git, and uses the lab credentials, so nothing has to be copied to your PC.

```bash
aws sts get-caller-identity --query Account --output text      # ACCOUNT_ID
aws s3 ls
aws rds describe-db-instances --query 'DBInstances[].[DBInstanceIdentifier,Engine,EngineVersion,DBInstanceClass,DBInstanceStatus,PubliclyAccessible,Endpoint.Address]' --output table
aws lambda list-functions --query 'Functions[].[FunctionName,Runtime,Handler,LastModified]' --output table
aws apigatewayv2 get-apis --query 'Items[].[Name,ApiId,ProtocolType,ApiEndpoint]' --output table
aws apigateway get-rest-apis --query 'items[].[name,id]' --output table
aws cognito-idp list-user-pools --max-results 20 --query 'UserPools[].[Name,Id]' --output table
```

Decide per resource:

| Found | Decision |
|---|---|
| S3 bucket from V1–V3 (name without dots) | **Reuse** it; step 2 adds HTTPS access |
| RDS PostgreSQL instance | **Reuse** if it is PostgreSQL ≥ 14 and you know the master password; run only the V4 files in step 4 |
| An API that is a **REST** API, or an HTTP API without a JWT authorizer | **Create a new HTTP API** in step 8 (cleaner than converting); delete the old one when V4 works |
| Old Lambda functions (`getCourses`, …) | Leave them until V4 works, then delete them |
| Cognito user pool | **Reuse** it if sign-in is by e-mail; add the groups and a new app client in step 7 |

## 2. S3 bucket served over HTTPS

The S3 *website* endpoint (`http://…s3-website-…`) has no HTTPS, which Cognito sign-in requires. The same bucket is also reachable through the **REST endpoint**, which is HTTPS:

`https://<BUCKET>.s3.us-east-1.amazonaws.com/index.html`

If you have no bucket yet: S3 → Create bucket → name without dots (dots break the HTTPS certificate), region us-east-1.

1. Bucket → **Permissions** → Block public access → Edit → untick **Block all public access** → Save (type `confirm`).
2. Bucket policy (replace `BUCKET`):

   ```json
   {
     "Version": "2012-10-17",
     "Statement": [{
       "Sid": "PublicReadSite",
       "Effect": "Allow",
       "Principal": "*",
       "Action": "s3:GetObject",
       "Resource": "arn:aws:s3:::BUCKET/*"
     }]
   }
   ```

3. Objects are uploaded in step 10, after `config.js` has the real values.

**Check:** upload any file (e.g. `index.html`) and open `https://BUCKET.s3.us-east-1.amazonaws.com/index.html`; it must show the file. A missing object returns 403 `AccessDenied` (not 404) because the policy grants no `s3:ListBucket`, so an empty bucket cannot be used for this check.

## 3. RDS PostgreSQL

Skip to the security-group part if you reuse an instance.

RDS → Create database:

| Setting | Value |
|---|---|
| Creation method | Standard create |
| Engine | PostgreSQL 16.x |
| Template | **Free tier** (or Dev/Test) |
| Availability | Single-AZ DB instance |
| Identifier | `cs361-db` |
| Master username | `cs361admin` |
| Password | Self managed; letters and digits only (it goes into a URL) → `DB_PASSWORD` |
| Instance class | `db.t4g.micro` (or `db.t3.micro`) |
| Storage | gp3, 20 GiB, **untick** storage autoscaling |
| Connectivity | Default VPC; **Public access: Yes**; new security group `cs361-rds-sg` |
| Monitoring | **Untick Enhanced Monitoring**; Performance Insights off |
| Additional configuration | Initial database name `cs361`; backup retention **7 days**; encryption on (default) |

After it becomes *Available*, copy the endpoint → `DB_ENDPOINT`.

**Security group `cs361-rds-sg`** (EC2 → Security groups):

- Inbound: PostgreSQL 5432 from **My IP** (your `/32`). Remove any `0.0.0.0/0` rule.
- Step 6 adds a second rule from the Lambda's security group.

**Check:** DBeaver connects (host `DB_ENDPOINT`, port 5432, database `cs361`, user `cs361admin`, SSL mode `require`).

## 4. Database schema and seed data

Run the files in this order. Each file is one transaction and stops at the first error.

| # | File | Fresh database | Existing V3 database |
|---|---|---|---|
| 1 | `db/schema_v3.sql` | run | **skip** |
| 2 | `db/seed_curricula.sql` | run | run once (adds TU107, fixes AND/OR prerequisites). It rebuilds the study plans, so do not re-run it after coordinators start editing |
| 3 | `db/migration_v4.sql` | run | run (safe to re-run) |
| 4 | `db/seed_v4_requirements.sql` | run | run (safe to re-run) |
| 5 | `db/seed_v4_faq.sql` | run | run (safe to re-run) |

**Option A — DBeaver:** open each file in an SQL editor connected to `cs361` and use *Execute SQL Script* (Alt+X).

**Option B — psql in Docker on your PC** (from the repository root; Git Bash):

```bash
export PGURL="host=DB_ENDPOINT port=5432 dbname=cs361 user=cs361admin password=DB_PASSWORD sslmode=require"
for f in schema_v3.sql seed_curricula.sql migration_v4.sql seed_v4_requirements.sql seed_v4_faq.sql; do
  MSYS_NO_PATHCONV=1 docker run --rm -v "$PWD/db:/db:ro" postgres:16-alpine psql "$PGURL" -v ON_ERROR_STOP=1 -q -f "/db/$f" || break
done
```

**Check:**

```sql
SELECT code, min_total_credits, min_gpax, max_regular_semesters FROM curricula ORDER BY code;
-- applied-cs and cis-cs: 123 / 2.00 / 16; cnc: empty (rules not configured)
SELECT count(*) FROM grad_requirement_categories;   -- 44
SELECT count(*) FROM faq_entries;                   -- 12
```

## 5. Build the Lambda package

On your PC (or in CloudShell after `git clone`):

```bash
cd backend
npm ci
npm test
npm run package
```

This creates `backend/lambda.zip` (about 0.9 MB): compiled JavaScript, the RDS CA certificate, and production dependencies only. Handler: `functions/api.handler`.

## 6. Lambda function in the VPC

**Security group first** (EC2 → Security groups → Create): name `cs361-lambda-sg`, default VPC, **no inbound rules**, default outbound. Then edit `cs361-rds-sg` → add inbound PostgreSQL 5432 from source **`cs361-lambda-sg`**.

Lambda → Create function:

| Setting | Value |
|---|---|
| Name | `cs361-api` |
| Runtime | Node.js 22.x, x86_64 |
| Execution role | **Use an existing role → LabRole** |
| Advanced → Enable VPC | Default VPC, **two or more subnets** (those RDS uses), security group `cs361-lambda-sg` |

Then:

1. Code → Upload from → .zip file → `backend/lambda.zip`.
2. Runtime settings → Edit → Handler `functions/api.handler`.
3. Configuration → General: memory **512 MB**, timeout **15 s** (must stay below API Gateway's 30 s).
4. Configuration → Environment variables:

   | Key | Value |
   |---|---|
   | `DATABASE_URL` | `postgres://cs361admin:DB_PASSWORD@DB_ENDPOINT:5432/cs361` (no `?sslmode=`; TLS is configured in code) |
   | `ALLOWED_ORIGINS` | `SITE_ORIGIN` (add `,http://localhost:3001` if you test the local site against AWS) |

5. Configuration → Concurrency: check the account limit first: `aws lambda get-account-settings --query AccountLimit`. If it is above ~30, set **reserved concurrency 20** (20 environments × 1 connection stays below the `db.t4g.micro` connection limit). If the account limit is 10, leave it unreserved and record that the account limit is the cap.
6. CloudWatch → Log groups → `/aws/lambda/cs361-api` → Edit retention → 14 days (the group appears after the first call).

**Check:** Test tab → event JSON:

```json
{ "version": "2.0", "rawPath": "/health", "requestContext": { "http": { "method": "GET" } }, "headers": {} }
```

Expected `statusCode: 200` and `"database":"ok"`. A timeout means the security-group rule from step 6 is missing; `"database":"unavailable"` with a password error means `DATABASE_URL` is wrong.

## 7. Cognito user pool, groups, app client

Cognito → User pools → Create (or open the existing pool):

| Setting | Value |
|---|---|
| Application type | **Single-page application (SPA)** — public client, no secret |
| Application name | `cs361-web` |
| Sign-in identifiers | **Email** |
| Self-registration | Off (accounts are created by the developer) |
| Required attributes | email (name optional) |
| Return URL | `SITE_ORIGIN/login.html` |
| MFA | **No MFA** (SMS needs an IAM role that Learner Lab cannot create) |

After creation:

1. **Domain:** Branding/Domain → create a Cognito domain prefix, e.g. `cs361-group12` → `COGNITO_DOMAIN` = `cs361-group12.auth.us-east-1.amazoncognito.com`.
2. **App client** `cs361-web` → Login pages → Edit:
   - Allowed callback URLs: `SITE_ORIGIN/login.html` (add `http://localhost:3001/login.html` only if you need it)
   - Allowed sign-out URLs: `SITE_ORIGIN/login.html`
   - OAuth grant type: **Authorization code grant**
   - Scopes: `openid`, `email`, `profile`
   - Copy the client ID → `CLIENT_ID`; copy the pool ID → `POOL_ID`.
3. **Groups** (exact names, lower case): `student`, `instructor`, `staff`, `coordinator`.
4. **Users** for every tester. The e-mail must equal the e-mail in the registrar CSV (students) or `advisor_email` (instructors). In CloudShell:

   ```bash
   POOL_ID=us-east-1_XXXX
   add_user() {  # add_user <email> <group> [group…]
     local email="$1"; shift
     aws cognito-idp admin-create-user --user-pool-id "$POOL_ID" --username "$email" \
       --user-attributes Name=email,Value="$email" Name=email_verified,Value=true \
       --desired-delivery-mediums EMAIL >/dev/null
     for g in "$@"; do aws cognito-idp admin-add-user-to-group --user-pool-id "$POOL_ID" --username "$email" --group-name "$g"; done
   }
   add_user your.name@dome.tu.ac.th coordinator instructor staff
   add_user tester.student@dome.tu.ac.th student
   ```

   Cognito e-mails each user a temporary password; they set a new one at first sign-in. `email_verified=true` matters: the API rejects unverified e-mails.

5. **Demo users from the sample registrar CSV.** The e-mails in `db/sample-registrar/registrar_2569-1.csv` use the fake domain `example.ac.th`, so `add_user` above would send their temporary passwords nowhere. Create these accounts without an e-mail and give them a permanent password instead (same CloudShell session, `POOL_ID` already set):

   ```bash
   DEMO_PASSWORD='Choose#OwnDemo1'   # policy: ≥ 8 chars, upper, lower, digit, symbol
   add_demo_user() {  # add_demo_user <email> <group> [group…]
     local email="$1"; shift
     aws cognito-idp admin-create-user --user-pool-id "$POOL_ID" --username "$email" \
       --user-attributes Name=email,Value="$email" Name=email_verified,Value=true \
       --message-action SUPPRESS >/dev/null
     aws cognito-idp admin-set-user-password --user-pool-id "$POOL_ID" --username "$email" \
       --password "$DEMO_PASSWORD" --permanent
     for g in "$@"; do aws cognito-idp admin-add-user-to-group --user-pool-id "$POOL_ID" --username "$email" --group-name "$g"; done
   }
   for id in 6609650011 6609650012 6609650013 6609650014 6609650015 6609650016 6609650017 6009650018 6709650020; do
     add_demo_user "s${id}@student.example.ac.th" student
   done
   add_demo_user advisor.a@example.ac.th instructor
   add_demo_user advisor.b@example.ac.th instructor
   ```

   `--message-action SUPPRESS` stops the invitation e-mail; `--permanent` skips the forced password change, so the account signs in at once. Each student name in the CSV describes its test case (e.g. `6609650011` meets every requirement, `6609650012` does not). Keep `DEMO_PASSWORD` out of the repository and the report.

**Check:** open `https://COGNITO_DOMAIN/login?client_id=CLIENT_ID&response_type=code&scope=openid+email+profile&redirect_uri=SITE_ORIGIN/login.html` — the Cognito sign-in page appears.

## 8. HTTP API with JWT authorizer, routes, throttling, CORS

Run in CloudShell (fill the first lines). It creates the API, the Lambda integration, the JWT authorizer, explicit routes (public without authorizer, private with it), the `$default` stage with throttling and access logs, and the permission for API Gateway to call the Lambda.

```bash
REGION=us-east-1
ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
LAMBDA_ARN=arn:aws:lambda:$REGION:$ACCOUNT_ID:function:cs361-api
POOL_ID=us-east-1_XXXX
CLIENT_ID=xxxxxxxxxxxxxxxxxxxxxxxxxx
SITE_ORIGIN=https://group12-cs361-v1-2026.s3.us-east-1.amazonaws.com

API_ID=$(aws apigatewayv2 create-api --name cs361-api-v4 --protocol-type HTTP \
  --cors-configuration "AllowOrigins=$SITE_ORIGIN,http://localhost:3001,AllowMethods=GET,POST,PUT,DELETE,OPTIONS,AllowHeaders=authorization,content-type,MaxAge=600" \
  --query ApiId --output text)
INTEGRATION_ID=$(aws apigatewayv2 create-integration --api-id $API_ID --integration-type AWS_PROXY \
  --integration-uri $LAMBDA_ARN --payload-format-version 2.0 --timeout-in-millis 29000 --query IntegrationId --output text)
AUTH_ID=$(aws apigatewayv2 create-authorizer --api-id $API_ID --name cognito-id-token --authorizer-type JWT \
  --identity-source '$request.header.Authorization' \
  --jwt-configuration Audience=$CLIENT_ID,Issuer=https://cognito-idp.$REGION.amazonaws.com/$POOL_ID \
  --query AuthorizerId --output text)

PUBLIC=("GET /health" "GET /courses" "GET /courses/{id}" "GET /curricula"
  "GET /curriculum/{curriculumId}" "GET /curriculum/{curriculumId}/electives" "GET /curriculum/{curriculumId}/requirements"
  "GET /qa/search" "POST /qa/questions")
PRIVATE=("GET /me" "GET /graduation/me" "GET /graduation/students" "GET /graduation/students/{studentCode}"
  "POST /registrar/imports" "GET /registrar/imports"
  "POST /curriculum/{curriculumId}/entries" "PUT /curriculum/{curriculumId}/entries" "DELETE /curriculum/{curriculumId}/entries"
  "GET /audit/curriculum-changes")
for r in "${PUBLIC[@]}"; do
  aws apigatewayv2 create-route --api-id $API_ID --route-key "$r" --target integrations/$INTEGRATION_ID >/dev/null && echo "public  $r"
done
for r in "${PRIVATE[@]}"; do
  aws apigatewayv2 create-route --api-id $API_ID --route-key "$r" --target integrations/$INTEGRATION_ID \
    --authorization-type JWT --authorizer-id $AUTH_ID >/dev/null && echo "private $r"
done

aws logs create-log-group --log-group-name /aws/apigateway/cs361-api-v4 2>/dev/null
aws logs put-retention-policy --log-group-name /aws/apigateway/cs361-api-v4 --retention-in-days 14
aws apigatewayv2 create-stage --api-id $API_ID --stage-name '$default' --auto-deploy \
  --default-route-settings ThrottlingRateLimit=20,ThrottlingBurstLimit=40 \
  --route-settings '{"POST /qa/questions":{"ThrottlingRateLimit":1,"ThrottlingBurstLimit":5},"POST /registrar/imports":{"ThrottlingRateLimit":1,"ThrottlingBurstLimit":2}}' \
  --access-log-settings "DestinationArn=arn:aws:logs:$REGION:$ACCOUNT_ID:log-group:/aws/apigateway/cs361-api-v4,Format={\"requestId\":\"\$context.requestId\",\"route\":\"\$context.routeKey\",\"status\":\"\$context.status\",\"latencyMs\":\"\$context.responseLatency\",\"email\":\"\$context.authorizer.claims.email\",\"ip\":\"\$context.identity.sourceIp\"}" >/dev/null

aws lambda add-permission --function-name cs361-api --statement-id apigw-$API_ID --action lambda:InvokeFunction \
  --principal apigateway.amazonaws.com --source-arn "arn:aws:execute-api:$REGION:$ACCOUNT_ID:$API_ID/*/*" >/dev/null
echo "API_URL=https://$API_ID.execute-api.$REGION.amazonaws.com"
```

Notes:

- The `$default` stage has no path prefix, so the Lambda needs no `API_BASE_PATH`. With a named stage (e.g. `prod`) set `API_BASE_PATH=/prod` on the Lambda.
- With CORS configured on the API, API Gateway answers preflight `OPTIONS` itself (no authorizer runs) and its CORS settings override the Lambda's headers.
- If a CLI call is denied in the lab, create the same items in the console: API Gateway → Create API → HTTP API → integration Lambda `cs361-api` → routes as listed → Authorization → JWT authorizer (issuer and audience as above) attached to the private routes → CORS → Stage `$default` throttling.

**Check:**

```bash
curl -s $API_URL/health                       # {"status":"ok","database":"ok",...}
curl -s -o /dev/null -w "%{http_code}\n" $API_URL/graduation/me      # 401 from API Gateway (no token)
curl -s $API_URL/curriculum/applied-cs/requirements | head -c 200
```

## 9. Alarms and e-mail (SNS)

```bash
TOPIC_ARN=$(aws sns create-topic --name cs361-alerts --query TopicArn --output text)
aws sns subscribe --topic-arn $TOPIC_ARN --protocol email --notification-endpoint your.name@dome.tu.ac.th
# confirm the subscription from the e-mail before continuing

alarm() {  # alarm <name> <namespace> <metric> <dimensions> <statistic> <threshold> <periods> <operator>
  aws cloudwatch put-metric-alarm --alarm-name "$1" --namespace "$2" --metric-name "$3" --dimensions $4 \
    --statistic "$5" --period 300 --evaluation-periods "$7" --threshold "$6" --comparison-operator "$8" \
    --treat-missing-data notBreaching --alarm-actions $TOPIC_ARN --ok-actions $TOPIC_ARN
}
alarm cs361-lambda-errors    AWS/Lambda  Errors            Name=FunctionName,Value=cs361-api         Sum     1  1 GreaterThanOrEqualToThreshold
alarm cs361-lambda-throttles AWS/Lambda  Throttles         Name=FunctionName,Value=cs361-api         Sum     1  1 GreaterThanOrEqualToThreshold
alarm cs361-api-5xx          AWS/ApiGateway 5xx            "Name=ApiId,Value=$API_ID Name=Stage,Value=\$default" Sum 5 1 GreaterThanOrEqualToThreshold
alarm cs361-rds-cpu          AWS/RDS     CPUUtilization    Name=DBInstanceIdentifier,Value=cs361-db Average 80 3 GreaterThanThreshold
alarm cs361-rds-storage      AWS/RDS     FreeStorageSpace  Name=DBInstanceIdentifier,Value=cs361-db Minimum 2000000000 1 LessThanThreshold
alarm cs361-rds-connections  AWS/RDS     DatabaseConnections Name=DBInstanceIdentifier,Value=cs361-db Maximum 18 1 GreaterThanThreshold
```

Six alarms cost about $0.60/month. **Check:** stop RDS for a few minutes and call `/health` a few times — the 5xx alarm e-mails you (keep the screenshot as V4 evidence).

## 10. Frontend configuration and upload

Edit `frontend/config.js` (the non-local branch):

```js
apiBaseUrl: 'API_URL',                       // no trailing slash
cognito: {
  domain: 'COGNITO_DOMAIN',                  // without https://
  clientId: 'CLIENT_ID',
  ...
}
```

Upload the whole `frontend/` folder to the bucket root. From CloudShell after `git clone` (or upload the folder in the S3 console with *Add folder*):

```bash
aws s3 sync frontend/ s3://$BUCKET/ --delete --exclude ".DS_Store" --cache-control "no-cache"
```

`no-cache` makes browsers revalidate every file, so testers never run old JavaScript after a fix (V6 introduces versioned, long-cached assets). JavaScript must be served as `text/javascript` (S3 sets it from the `.js` extension); otherwise module scripts do not run.

**Check:** open `SITE_ORIGIN/index.html` → pages load; `courses.html` shows courses; `login.html` → "เข้าสู่ระบบด้วยบัญชีมหาวิทยาลัย" → Cognito → back to the site signed in.

## 11. Import the test data and run the role checklist

1. Sign in as a **staff** user → `registrar-import.html` → upload `db/sample-registrar/registrar_2569-1.csv` with "as of" 1/2569 → status *นำเข้าครบ*. For real testers, first edit the CSV so the testers' e-mails replace the synthetic ones (see `document/v4/user-testing-v4.md`).
2. Work through the matrix; record pass/fail and screenshots:

| # | As | Action | Expected |
|---|---|---|---|
| 1 | guest | `courses.html`, `program.html#requirements`, `qa.html` | data shown, no sign-in needed |
| 2 | guest | `graduation-requirements.html` | sign-in prompt, no data |
| 3 | student | `graduation-requirements.html` | own result only; verdict, debt, credits, 16-semester limit |
| 4 | student | call `/graduation/students` with own token (browser devtools) | 403 |
| 5 | student with no registrar row | `graduation-requirements.html` | "no registrar data" message with latest import term |
| 6 | instructor | `graduation-status.html` | only own advisees; non-advisee → 403 message |
| 7 | staff | `graduation-status.html` | all students; 6609650016 shows INCOMPLETE_DATA with missing term |
| 8 | staff | import `registrar_with_errors.csv`, then again | partial with row errors; then duplicate (409) |
| 9 | staff | import `registrar_broken.csv` | failed; previous data unchanged |
| 10 | coordinator | `curriculum-edit.html`: edit an entry | saved; appears in history with your e-mail |
| 11 | coordinator | edit the same entry in two tabs | second save → "edited by someone else" (409) |
| 12 | coordinator | change a row in DBeaver | history shows it with source "db" |
| 13 | any | expired / edited token | 401 from API Gateway |
| 14 | — | stop RDS, open `courses.html` | stale-data banner with cached data; `/health` 503; alarm e-mail |

## 12. Cost control and backups

At the end of every working session:

```bash
aws rds stop-db-instance --db-instance-identifier cs361-db      # stops instance charges (storage still billed)
```

Start it again with `aws rds start-db-instance …` (takes ~5 minutes). Weekly backup kept outside AWS (from your PC; needs RDS running and your IP allowed):

```bash
MSYS_NO_PATHCONV=1 docker run --rm -v "$PWD:/out" postgres:16-alpine \
  pg_dump "host=DB_ENDPOINT dbname=cs361 user=cs361admin password=DB_PASSWORD sslmode=require" -Fc -f /out/cs361-$(date +%F).dump
```

Do **not** commit dumps (they contain personal data in real use). Approximate running cost: ~$0.60/day with RDS running (see architecture §9). Check *AWS Details → Budget* in the lab page regularly.

## 13. Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Login button: "การเข้าสู่ระบบต้องเปิดเว็บผ่าน HTTPS" | Site opened via the `s3-website` HTTP URL | Use `https://BUCKET.s3.us-east-1.amazonaws.com/login.html` |
| Cognito error `redirect_mismatch` | Callback URL differs (path, trailing slash, http/https) | Make the app client's callback exactly `SITE_ORIGIN/login.html` |
| Every API call: CORS error in console | `SITE_ORIGIN` missing from API CORS, or typo | `aws apigatewayv2 update-api --api-id $API_ID --cors-configuration …` |
| 401 on private routes after sign-in | Authorizer audience ≠ client ID, or issuer has wrong pool ID | Fix the authorizer; the frontend sends the **ID** token |
| 403 `Requires role: …` | User not in the group, or group name differs | Add to the exact group; sign out and in again (groups are in the token) |
| 403 `Your account has no verified email` | User created without `email_verified=true` | `aws cognito-idp admin-update-user-attributes … Name=email_verified,Value=true` |
| Student sees "no registrar data" | E-mail in CSV ≠ Cognito e-mail | Fix the CSV (lower-case) and re-import |
| Lambda timeout after 15 s on every call | Lambda cannot reach RDS | RDS SG must allow 5432 from `cs361-lambda-sg`; both in the same VPC |
| `self signed certificate in certificate chain` | `sslmode` in `DATABASE_URL` overrides the CA settings | Remove `?sslmode=…` from the URL |
| `/health` 503 | RDS stopped or wrong password | Start RDS; check `DATABASE_URL` |
| 404 `route_not_found` from the Lambda | Named stage without `API_BASE_PATH` | Use `$default` or set `API_BASE_PATH=/stage` |
| Page loads but scripts do nothing | `.js` uploaded with the wrong `Content-Type` | Re-upload with `aws s3 sync` (or set metadata `text/javascript`) |
