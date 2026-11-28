# Architecture V7 — Integrated System

Group 12 · CS361 · Curriculum Information & Graduation Verification System

| | |
|---|---|
| Version requirement | Integrate curriculum browsing and search, question asking, graduation verification from real data, and curriculum management by authorised users, and review the architecture's Security, Availability, Performance, Cost and Auditability as a whole |
| Due | Date and time of the final exam (registrar timetable) |
| Status | **Proposed.** Measured values marked *TBD* come from V7-08 and V7-09, and the V6 results are carried in |
| Builds on | `document/v4/architecture-v4.md`, `document/v5/architecture-v5.md`, `document/v6/architecture-v6.md` |
| Issues | V7-01 – V7-11 in `document/plan/issues-v4-v7.md` |

## 1. Summary

V7 completes the functional scope and reviews the whole architecture.

- **FR9, usage statistics.** A privacy-first `usage_events` table records what kind of action happened, never who did it. A statistics page for coordinators and staff shows:
  - frequent search terms;
  - question categories;
  - use of the graduation check;
  - how fresh the registrar data is.
- **Q&A answering workflow.** Staff and coordinators answer stored questions, assign categories, and promote good answers to the FAQ. Askers read answers through a reference link.
- **Scheduled jobs.** EventBridge **rules**, not Scheduler, invoke a maintenance Lambda for:
  - a daily check on registrar data staleness, alarmed through a CloudWatch metric;
  - a weekly purge of data past its retention period.
- **Architecture review** across the five quality attributes (section 7). The review uses evidence from V4–V7: role tests, failure tests, rebuild rehearsals, before/after measurements, a backup-restore drill, and user testing.
- **ADR index** of every decision since V4, with its status (section 9).

### Baseline carried forward

- **V4:**
  - the frontend is served from the S3 HTTPS REST endpoint (no CloudFront);
  - an API Gateway HTTP API checks Cognito ID tokens with a JWT authorizer;
  - one API Lambda with an internal router runs in the VPC, with RDS PostgreSQL single-AZ (no Multi-AZ);
  - the graduation verdict has three states, plus `dataStatus`;
  - the audit log is written by Postgres triggers, and `LabRole` is the only IAM role.
- **V5:** SAM stacks deployed from CloudShell; private RDS with the `db-admin` migration Lambda; CI on GitHub Actions.
- **V6:**
  - a measured esbuild bundle and Lambda sizing;
  - precomputed `graduation_results`;
  - HTTP and in-memory caching;
  - asynchronous S3 registrar import with a DLQ.

## 2. What changed from V6

| Area | V6 | V7 | Why |
|---|---|---|---|
| FR9 | Not implemented | `usage_events`, `GET /stats/summary`, `stats.html` | The last functional requirement |
| Q&A | Questions stored but never answered | Inbox, answers, categories, promotion to the FAQ, FAQ editing (audited), answer lookup by reference ID | Closes the FR2 loop, and feeds FR9 question categories |
| Scheduled work | None | EventBridge rules → `maintenance` Lambda: daily staleness check, weekly retention purge | Proactive availability, and enforcement of the privacy retention periods |
| Database access | All functions connect as one application user | Separate DB roles: `app_api`, `app_maint`, `app_migrator`; master user for break-glass only | Least privilege where IAM cannot provide it |
| Browser security | No security headers | CSP `<meta>` on every page; no inline scripts | XSS defence without a CDN |
| Audit | Curriculum changes and import batches | Adds FAQ changes; personal-data views traced through API access logs that carry the caller's email | Auditability review |
| Recovery | Backups configured, rebuild rehearsed (V5) | PITR restore and off-account restore drilled, with RTO and RPO measured | Availability evidence |
| New tables and columns | — | `usage_events`; `questions.category` | |

## 3. Architecture diagram

```mermaid
flowchart LR
  U["Browser<br/>guest, student, instructor,<br/>staff, coordinator"]
  U -- "HTTPS" --> S3W["S3 site bucket<br/>HTTPS REST endpoint,<br/>CSP meta on every page"]
  U -- "Hosted UI + PKCE" --> COG["Cognito user pool<br/>student, instructor,<br/>staff, coordinator"]
  U -- "HTTPS + ID token" --> API["API Gateway HTTP API<br/>JWT authorizer, throttling,<br/>CORS allow-list, access logs"]
  U -- "presigned POST, CSV" --> S3I["S3 imports bucket<br/>private, SSE-S3, 30-day lifecycle"]
  API --> L["Lambda api<br/>courses, Q and A, graduation,<br/>curriculum admin, stats"]
  EB["EventBridge rules<br/>daily and weekly cron"] -- "invoke via resource policy" --> M
  subgraph VPC["Default VPC - DB has no public address"]
    L -- "TLS as app_api" --> RDS[("RDS PostgreSQL, single-AZ<br/>curricula, registrar snapshot,<br/>graduation_results, Q and A,<br/>usage_events, audit log")]
    W["Lambda import-worker"] -- "TLS as app_api" --> RDS
    M["Lambda maintenance<br/>staleness check, retention purge"] -- "TLS as app_maint" --> RDS
    DBA["Lambda db-admin<br/>migrations"] -- "TLS as app_migrator" --> RDS
    GWE["S3 gateway endpoint"]
  end
  S3I -- "ObjectCreated" --> W
  W -- "GetObject" --> GWE
  GWE --> S3I
  W -. "failed after retries" .-> DLQ["SQS dead-letter queue"]
  L -. "logs" .-> CW["CloudWatch<br/>dashboard, alarms"]
  W -. "logs" .-> CW
  M -. "EMF metric RegistrarDataAgeDays" .-> CW
  DLQ -. "queue depth" .-> CW
  CW --> SNS["SNS email"]
  RDS -. "automated backups, PITR" .-> BK["RDS backups, 7 days"]
  RDS -. "weekly pg_dump via break-glass" .-> OFF["Off-account dump"]
  CS["CloudShell deploy.sh<br/>SAM: web, auth, data, app"] -. "deploys" .-> API
```

## 4. Components

| Component | Purpose | AWS service | Since |
|---|---|---|---|
| Site | Thai-language static UI: course search, program and requirements, Q&A, graduation pages, curriculum editor, import, Q&A inbox, statistics | S3 REST endpoint (HTTPS) | V1 (HTTPS since V4) |
| Identity | Sign-in, four groups, verified email as identity | Cognito user pool, Hosted UI + PKCE | V3 (staff group since V4) |
| API | Routing, JWT validation, throttling, CORS, access logs | API Gateway HTTP API | V2 (JWT since V4) |
| `api` function | Router, role checks, graduation engine (read path), Q&A, curriculum admin, statistics, usage events | Lambda (Node.js, `LabRole`, VPC) | V2, extended each version |
| `import-worker` function | Applies registrar files; precomputes results | Lambda, triggered by S3 | V6 |
| `maintenance` function | Staleness metric; retention purge | Lambda, triggered by EventBridge rules | **V7** |
| `db-admin` function | Ordered, checksummed migrations | Lambda, invoked by the deploy script | V5 |
| Database | System of record | RDS PostgreSQL, single-AZ, private, TLS, encrypted at rest | V2 (private since V5) |
| Imports bucket | Short-lived raw registrar files | S3, private, SSE-S3, 30-day lifecycle | V6 |
| DLQ | Failed import events, kept for redrive | SQS | V6 |
| Scheduler | Daily and weekly jobs | EventBridge rules (schedule expressions) | **V7** |
| Monitoring | Dashboard, Logs Insights queries, alarms → email | CloudWatch, SNS | V4 (dashboard since V6) |
| IaC and deploy | Four stacks; one-command deploy and rebuild | CloudFormation (SAM), CloudShell | V5 |
| CI | Typecheck, tests, migrations on a fresh Postgres, template lint | GitHub Actions | V5 |

## 5. Requirement traceability (FR1–FR9)

| FR | Pages | Endpoints | Tables | Evidence | Issues |
|---|---|---|---|---|---|
| FR1 Browse and search curricula, plans, courses, prerequisites, graduation conditions | `index.html`, `courses.html`, `program.html`, `about-cs.html` | `GET /courses`, `/courses/{id}`, `/curricula`, `/curriculum/{curriculumId}`, `/curriculum/{curriculumId}/electives`, `/curriculum/{curriculumId}/requirements` | `curricula`, `courses`, `curriculum_courses`, `course_prerequisites`, `curriculum_elective_courses`, `grad_requirement_categories`, `grad_requirement_courses` | Guest column of the access matrix; caching before/after (V6) | #75, #84, #95, #99, #100, V6-06 |
| FR2 Ask questions and get answers or related information | `qa.html`, `qa-admin.html` | `GET /qa/search`, `POST /qa/questions`, `GET /qa/questions/{id}`, `GET\|PUT /qa/questions`, `POST\|PUT\|DELETE /faq` | `faq_entries`, `questions` | Phrasing tests (#77); final user test | #77, #87, #97, V7-04, V7-05 |
| FR3 Sign-in and role-based access | `login.html`, `layout.js` menus | Hosted UI; `GET /me`; JWT authorizer on protected routes | `users` | Role access matrix and invalid-token tests (#103) | #69, #80, #89, #92, #101, #103 |
| FR4 Students check their own graduation status from registrar data | `graduation-requirements.html` | `GET /graduation/me` | `students`, `student_course_records`, `grad_requirement_*`, `graduation_results` | Engine unit tests per case; TC1 with real users | #81, #83, #93, #106, V6-05 |
| FR5 Instructors and staff check students they are responsible for | `graduation-status.html` | `GET /graduation/students`, `GET /graduation/students/{studentCode}` | `students.advisor_email` | Advisee and non-advisee tests; TC2 with real users | #83, #94, #106 |
| FR6 Receive and import registrar data | `registrar-import.html` | `POST\|GET /registrar/imports`, `GET /registrar/imports/{id}`; S3 `ObjectCreated` | `registrar_import_batches`, `students`, `student_course_records` | Failure tests (#104); DLQ drill (V6-07) | #76, #82, #98, V6-07 |
| FR7 Coordinators add and edit curriculum data | `curriculum-edit.html` | `POST\|PUT\|DELETE /curriculum/{curriculumId}/entries` | `curriculum_courses`, `courses` (`version`) | 409 conflict test; role tests | #85, #96 |
| FR8 Change history: who changed what and when | History panel in `curriculum-edit.html` | `GET /audit/curriculum-changes` | `curriculum_edit_log` (append-only) | Trigger tests: API against DBeaver source; update and delete blocked | #73, #86, #96, V7-04 |
| FR9 Usage statistics for administrators | `stats.html` | `GET /stats/summary` | `usage_events` | Normalisation and threshold tests; added latency < 5 ms | V7-01, V7-02, V7-03 |

"Administrators" for FR9 means `coordinator` and `staff`, the roles that run the programme.

## 6. Main data flows

### 6.1 Question lifecycle (FR2 → FR9)

```mermaid
sequenceDiagram
  autonumber
  actor Guest
  actor Staff
  participant Q as qa.html / qa-admin.html
  participant L as Lambda api
  participant DB as RDS PostgreSQL
  Guest->>Q: type a question
  Q->>L: GET /qa/search?q=...
  L->>DB: match FAQ keywords + course names
  L->>DB: INSERT usage_events (qa_search, role=guest, normalised query)
  L-->>Q: FAQ entries + related courses
  Guest->>Q: no good answer, submit question
  Q->>L: POST /qa/questions
  L->>DB: INSERT questions (status open)
  L-->>Q: reference ID (shown as a link)
  Staff->>Q: open inbox
  Q->>L: GET /qa/questions?status=open
  Staff->>Q: answer + category, promote to FAQ
  Q->>L: PUT /qa/questions/{id}, POST /faq
  L->>DB: UPDATE questions, INSERT faq_entries (audit trigger logs actor)
  Guest->>Q: open reference link later
  Q->>L: GET /qa/questions/{id}
  L-->>Q: status + answer only (no contact email)
```

### 6.2 Graduation check with usage recording (FR4, FR5, FR9)

1. Browser → API (ID token) → `api` Lambda. The role check runs, and the student is resolved (own record, advisee, or any student for staff).
2. The result comes from `graduation_results`, and is recomputed if stale (ADR-V6-4).
3. The Lambda inserts one `usage_events` row (`graduation_check`, caller role, curriculum, verdict). A failed insert is logged and does not affect the response.
4. API Gateway's access log records the route, the student code in the path, the caller's email claim and the status. This answers "who viewed whose record" (ADR-V7-8).

### 6.3 Registrar import (FR6)

The asynchronous flow is unchanged from V6, section 6.2. In V7, the daily staleness job watches its output: if no batch has been applied within the threshold, an alarm emails staff before students meet stale data.

### 6.4 Curriculum edit and audit (FR7, FR8)

1. The coordinator edits an entry, sending its `version`.
2. `withTx(actor)` sets `app.actor_email` and `app.actor_role`.
3. The update succeeds, or returns 409 if the version is stale.
4. The trigger appends to `curriculum_edit_log`, which `app_api` can insert into but never update or delete.
5. The history panel reads it through `GET /audit/curriculum-changes`.

### 6.5 Scheduled jobs

| Rule | Schedule (UTC → Bangkok) | Payload | Action |
|---|---|---|---|
| `g12-staleness-daily` | `cron(0 1 * * ? *)` → 08:00 daily | `{"task":"staleness-check"}` | For each curriculum, compute days since the last applied batch and emit the EMF metric `RegistrarDataAgeDays`. The alarm above the threshold sends email through SNS |
| `g12-retention-weekly` | `cron(0 19 ? * SAT *)` → Sunday 02:00 | `{"task":"retention-purge"}` | As `app_maint`: delete `usage_events` older than 180 days; clear `questions.contact_email` 90 days after a question is answered or closed; log the counts. Never touches `curriculum_edit_log` |

## 7. Architecture review by quality attribute

### 7.1 Security

| Area | Main threat | Controls | Residual risk |
|---|---|---|---|
| Identity | Account takeover; stolen tokens | Cognito Hosted UI with PKCE; email verified; self sign-up off; user-existence errors hidden; tokens cleared on expiry and sign-out | No MFA (Learner Lab: SMS or MFA would create an IAM role). In production, the university IdP would be federated |
| Authorization | Privilege escalation; reading another student's record (IDOR) | JWT authorizer, plus every role check in one Lambda module; advisees matched on the verified email; full role-by-route matrix tested (#103) | Errors in that one module affect every route. Mitigated by matrix tests in CI |
| Input handling | SQL injection; stored XSS through names, questions, FAQ | Parameterised SQL only; validation on every route; rendering through `textContent` only; CSP `<meta>` with `script-src 'self'` | A CSP in a meta tag cannot set `frame-ancestors`, so clickjacking is only partly mitigated |
| Transport | Eavesdropping | HTTPS for the site, API and Cognito; `rds.force_ssl=1` with CA verification | None significant |
| Data at rest | Disk or snapshot exposure | RDS storage encryption; SSE-S3 on buckets; secret generated by Secrets Manager | The resolved password is visible in the Lambda configuration to anyone with account console access (only the developer in Learner Lab) |
| Network | Direct database access | No public DB address; security groups referencing security groups; break-glass only through a template parameter | Default-VPC subnets have an internet-gateway route, but the database has no public IP |
| Least privilege | Over-broad permissions | **IAM is fixed to `LabRole`**, so the database becomes the enforcement layer: `app_api` cannot update or delete audit or usage rows, `app_maint` can only purge, `app_migrator` owns DDL (ADR-V7-6) | Any function could call any AWS API `LabRole` allows. The intended least-privilege IAM policies are documented for a normal account |
| Personal data | Over-collection; long retention | `usage_events` has no identity column; search terms shown only at count ≥ 3; raw CSVs expire after 30 days; contact emails purged after 90 days | The registrar snapshot is kept while it is current, which is required for FR4 and FR5 |
| Abuse | Question spam; brute-force load | Stage throttling plus stricter route throttles on `POST /qa/questions` and `POST /registrar/imports` | No WAF (cost and lab limits) |
| Supply chain | Vulnerable dependencies | Lockfile; `npm audit --omit=dev` gate; small dependency set (esbuild bundle) | Transitive vulnerabilities between audits |
| Secrets in git | Leaked credentials | Generated config gitignored; GitHub secret scanning on the public repository; no AWS keys in CI | — |

### 7.2 Availability

**Failure modes**

| Failure | User impact | Detection | Mitigation | Recovery |
|---|---|---|---|---|
| RDS stopped or failed | Dynamic pages fail. Course pages show last-good data, and other pages show clear 503 messages | API 5xx alarm; `/health` | Single-AZ accepted (ADR-#73); client fallback (ADR-#78) | Restart: minutes. Restore: RTO measured in V7-08 |
| Registrar data missing or stale | Verdict `INCOMPLETE_DATA`, with the missing or stale terms named | `RegistrarDataAgeDays` alarm (daily) | Verdicts only ever come from the last good snapshot (ADR-#69) | Staff import a new file |
| Malformed registrar file | None, because the file is rejected | Batch `failed`; DLQ alarm if the worker crashes | Bad files never overwrite the snapshot | Fix the file and re-upload, or redrive the DLQ |
| Cognito unavailable | No sign-in. Public features keep working | User reports | — | Wait (regional managed service) |
| Load above the throttle | 429, followed by client backoff and retry for GETs | `Throttles` alarm; 429 rate in access logs | Stage and route throttles below the concurrency quota | Automatic |
| Faulty deploy | 5xx on affected routes | Lambda `Errors` alarm; smoke test in `deploy.sh` | CI gate; smoke test | Redeploy the previous git SHA with `deploy.sh` |
| S3 site unavailable | Whole UI down | Manual | None (regional service) | Wait |
| Lab session ended | Behaviour recorded in #67 (whether the API and RDS keep serving) | — | Testers scheduled inside sessions | Start the lab |
| Credit exhausted (account wiped) | Total loss | Spend checked weekly | IaC (V5) plus weekly off-account `pg_dump` | Rebuild + restore: measured in V5-09 and V7-08 |

**Recovery targets** (measured in V7-08)

| Scenario | RPO target | RTO target | Measured RPO | Measured RTO |
|---|---|---|---|---|
| Accidental data change, inside the account (PITR) | ≤ 5 min | ≤ 1 h | *TBD* | *TBD* |
| Instance lost, inside the account (latest snapshot or PITR) | ≤ 5 min | ≤ 1 h | *TBD* | *TBD* |
| Account wiped (IaC rebuild + weekly dump) | ≤ 7 days | ≤ 3 h | *TBD* | *TBD* |

### 7.3 Performance

| Path | Decision | Before (V6-02) | After (V6-08) |
|---|---|---|---|
| Graduation check p95, warm, 20 requests/s | Precompute + bundle + sizing | *TBD* | *TBD* |
| Cold-start `Init Duration` p50 | esbuild bundle | *TBD* | *TBD* |
| Registrar import, 50k rows | Asynchronous worker | *TBD* (synchronous limit) | *TBD* |
| Course pages, API calls per repeat view | HTTP + warm cache | *TBD* | *TBD* |
| Cost of FR9 recording | One insert per event | — | target < 5 ms p95 (*TBD*) |

### 7.4 Cost

| Item | Monthly (us-east-1, approximate) | Note |
|---|---|---|
| RDS micro, single-AZ, 24/7, plus 20 GB storage | ≈ $14–15 | Dominant. Stop it outside use; Learner Lab bills RDS even after **End Lab** |
| Lambda + HTTP API at class scale | < $1 | ≈ $0.002–0.003 per 1,000 requests (V6 model) |
| Secrets Manager, alarms, SNS, SQS, S3, EventBridge | ≈ $1.5 | Gateway endpoint free; a few dozen scheduled invocations a month |
| Avoided by design | — | NAT gateway ≈ $33, interface endpoints ≈ $7.30 per AZ each, RDS Proxy ≈ $22, ElastiCache ≈ $12+, provisioned concurrency ≈ $5.40 per environment, public IPv4 ≈ $3.65 |

Learner Lab credit used per version (V4: *TBD*, V5: *TBD*, V6: *TBD*, V7: *TBD*) is recorded in V7-09 against the $50 budget.

### 7.5 Auditability

| What is traced | Where | Readable by | Retention | Tamper resistance |
|---|---|---|---|---|
| Curriculum changes (FR8) | `curriculum_edit_log`: old and new values, actor email and role, source `api` or `db` | Coordinator, through the API | Indefinite | Triggers block `UPDATE`, `DELETE` and `TRUNCATE`; `app_api` can only insert |
| FAQ changes | Same log (`entity_type = faq_entries`) | Coordinator | Indefinite | Same |
| Registrar imports | `registrar_import_batches`: uploader, SHA-256, as-of term, counts, row errors; raw file in S3 | Staff | Batches indefinite; raw files 30 days | SHA-256 identifies the exact file applied |
| Who viewed whose graduation record | API Gateway access logs: route, path (student code), caller email claim, status, time | Developer (CloudWatch) | 90 days | Outside the application database; the app cannot edit it |
| Schema changes | `schema_migrations`: version, checksum, applied time, applied by | Developer | Indefinite | Checksum mismatch stops migrations |
| Deployments | CloudFormation stack events; git SHA in the site footer and deploy log | Developer | Stack lifetime | Template in git, reviewed by PR |
| Scheduled jobs | `maintenance` Lambda logs with row counts | Developer | 90 days | — |
| Usage (FR9) | `usage_events` | Coordinator, staff (aggregates only) | 180 days | Deliberately anonymous; not an audit of individuals |

## 8. Architecture decision records (V7)

### ADR-V7-1 · Store usage events in PostgreSQL

- **Context.** FR9 needs counts of searches, question types and graduation checks over time, shown inside the application.
- **Decision.** The `api` Lambda inserts one row into `usage_events` per relevant action, in the request path, wrapped so a failure never affects the response. Statistics are SQL aggregates over indexed columns.
- **Alternatives considered**

| Option | For | Against | Verdict |
|---|---|---|---|
| **PostgreSQL `usage_events`** | Same database and SQL; easy joins to curricula; queryable by the stats page; transactional purge | Adds a write per event; grows the DB (small at this scale) | **Chosen** |
| Structured logs + CloudWatch Logs Insights | No DB writes | The stats page would call the Logs Insights API from a VPC Lambda, which needs an interface endpoint or NAT; pay per GB scanned; retention tied to the log group | Rejected |
| Kinesis Data Firehose → S3 → Athena | Scales to huge volumes | Overkill; several services; Athena query latency; IAM roles for Firehose | Rejected |
| Third-party web analytics | No backend work | Sends student behaviour to a third party; cannot see server-side verdicts | Rejected on privacy |

- **Trade-offs.** The write cost is measured (target < 5 ms at p95). A daily roll-up table can be added if the aggregate queries slow down.
- **Consequences.** `app_api` gets insert and select on `usage_events`; only `app_maint` can delete from it.

### ADR-V7-2 · Usage data carries no identity

- **Context.** Usage data can reveal who searched for what, or which student checked their status and failed. The project brief stresses privacy.
- **Decision.**
  - No email, student code, name, IP or token is ever stored in `usage_events`; only the caller's role, curriculum, normalised query, question category and verdict.
  - Search terms are shown only when they occur at least 3 times in the period.
  - Rows are deleted after 180 days.
- **Alternatives considered.**
  - *Store user IDs for richer analysis* (for example, repeat checks per student): more insight, but personal data with no FR9 need.
  - *Hash user IDs:* pseudonymous, but still linkable across events.
- **Trade-offs.** Cannot count distinct users, only events.
- **Consequences.** The "who viewed what" question is answered by access logs (ADR-V7-8), not by usage data.

### ADR-V7-3 · Answers are delivered through a reference link, not email

- **Context.** Guests can ask questions without signing in. Sending email would need SES, and a Lambda inside the VPC has no route to SES without an interface endpoint or NAT.
- **Decision.** After submitting, the asker gets a link with the question's unguessable ID. `GET /qa/questions/{id}` returns only the status and the answer. Staff may still contact askers who left an email, outside the system; such emails are purged after 90 days.
- **Alternatives considered.**
  - *SES email notifications:* best experience, but endpoint or NAT cost, sandbox limits, and storing more personal data.
  - *Require sign-in to ask:* excludes guests, which FR2 serves.
- **Trade-offs.** The asker has to come back to see the answer.
- **Consequences.** Good answers are promoted to the FAQ, so later visitors find them through search, which matters more than notifying one person.

### ADR-V7-4 · Schedule jobs with EventBridge rules, and alert through metrics

- **Context.** Staleness checks and retention purges must run without a person. EventBridge Scheduler needs an execution role, which Learner Lab does not let us create.
- **Decision.**
  - `AWS::Events::Rule` with schedule expressions targets the `maintenance` Lambda, authorised by an `AWS::Lambda::Permission` resource policy, so no IAM role is needed.
  - The Lambda reports through the CloudWatch Embedded Metric Format, which goes through its logs and needs no network call.
  - A CloudWatch alarm on the metric publishes to SNS.
- **Alternatives considered**

| Option | For | Against | Verdict |
|---|---|---|---|
| EventBridge Scheduler | Time zones, one-off schedules | Needs its own execution role | Not possible |
| **EventBridge rules** | Resource policy only; defined in the template | UTC cron only; at-least-once delivery | **Chosen** |
| `pg_cron` inside RDS | No extra service | Extension availability and DB parameter changes; jobs invisible to CloudWatch | Rejected |
| Lambda calling SNS directly | Simple | The VPC Lambda needs an SNS interface endpoint (≈ $7.30 per month per AZ) or NAT | Rejected |

- **Trade-offs.** Schedules are written in UTC, with Bangkok time in comments. Jobs must be idempotent, which the purge is.
- **Consequences.** V7-06 checks whether rules fire while the lab session is ended. If they do not, the jobs are also run by hand at the start of each session.

### ADR-V7-5 · Browser security headers through a CSP `<meta>` tag

- **Context.** S3 can only serve standard object metadata headers (`Content-Type`, `Cache-Control` and similar), not `Content-Security-Policy` or HSTS. CloudFront response-header policies are unavailable.
- **Decision.** Every page carries `<meta http-equiv="Content-Security-Policy">`:
  - `default-src 'self'`;
  - `script-src 'self'`;
  - `connect-src` limited to the API and the Cognito domain;
  - Google Fonts allowed for styles and fonts;
  - `img-src 'self' data:`.

  All inline scripts move into files.
- **Alternatives considered.**
  - *CloudFront with a response-headers policy:* the production answer, but unavailable.
  - *Serve HTML from a Lambda Function URL that adds headers:* possible, but it puts a Lambda on every page load.
  - *No CSP:* relies on output encoding alone.
- **Trade-offs.** A meta CSP cannot set `frame-ancestors`, `report-uri` or `sandbox`, and HSTS cannot be sent.
- **Consequences.** Recorded as a residual risk, with CloudFront in the production path (section 10).

### ADR-V7-6 · Use database roles as the least-privilege boundary

- **Context.** Every function runs as `LabRole`, which cannot be narrowed (#46). The audit log's integrity currently relies on triggers alone, and the master user can disable triggers.
- **Decision.** Three login roles, each Lambda connecting as its own:
  - `app_api` (used by `api` and `import-worker`): DML on application tables, `INSERT` only on `curriculum_edit_log` and `usage_events`, no DDL.
  - `app_maint` (used by `maintenance`): limited `DELETE` for the retention purge, and `SELECT` for staleness.
  - `app_migrator` (used by `db-admin`): owns the schema.

  The master user is kept for break-glass only.
- **Alternatives considered.**
  - *One application user* (V4–V6): simpler, but any SQL injection or bug could rewrite history.
  - *Row-level security per role:* finer, but the API already enforces row scope, and RLS duplicates it with harder debugging.
- **Trade-offs.** More credentials, though all are generated in Secrets Manager, and grants must be maintained in migrations.
- **Consequences.** V7-07 tests a forbidden statement for each role. #46 closes with this compensating control and the IAM policy that would apply in a normal account.

### ADR-V7-7 · Recovery: PITR + off-account dump + IaC rebuild; single-AZ accepted

- **Context.** Multi-AZ is not supported in Learner Lab. Running out of credit wipes the account, including its snapshots.
- **Decision.** Three layers:
  1. Automated backups (7 days) and PITR, for mistakes and instance loss.
  2. A weekly `pg_dump` stored outside AWS, taken through the break-glass parameter, for account loss.
  3. The V5 templates and deploy script, to rebuild everything else.

  All three are drilled, with RTO and RPO measured (V7-08).
- **Alternatives considered.**
  - *Multi-AZ:* not supported, and it doubles the database cost.
  - *A read replica in another region:* cost and lab limits.
  - *Snapshot export to S3:* stays inside the account that might be wiped.
- **Trade-offs.**
  - Recovering from an account wipe can lose up to 7 days of data.
  - An AZ failure means downtime until a restore.
  - Both are acceptable for a term-project service, but not for production.
- **Consequences.** The availability review (section 7.2) states these limits openly. Finalises ADR-#73.

### ADR-V7-8 · Trace access to personal data through API access logs

- **Context.** Instructors and staff can view students' academic records. Accountability asks who looked at which record, and when.
- **Decision.** The HTTP API's JSON access log includes `$context.authorizer.claims.email`, the route, the path (which contains the student code), the status and the time, with 90-day retention.
- **Alternatives considered.**
  - *An `access_log` table written by the Lambda:* queryable in the app, but adds a write per view, and the same database user could alter it.
  - *Nothing:* no accountability for personal-data access.
- **Trade-offs.** Reading the log needs CloudWatch access, which only the developer has in Learner Lab. A staff-facing report would be a future feature.
- **Consequences.** Logs contain student codes on purpose. They contain no grades, names or tokens (checked in V7-07).

## 9. ADR index (V4–V7)

Statuses: **Accepted** (implemented and kept), **Proposed** (designed, to be accepted when the version ships), **Amended by** (still valid, but refined by a later ADR), **Superseded by** (replaced).

| ID | Decision | Version | Status |
|---|---|---|---|
| ADR-#67 | Serve the frontend from the S3 REST endpoint over HTTPS (no CloudFront) | V4 | Accepted. Production path: CloudFront (section 10) |
| ADR-#68 | Exchange registrar data as batch CSV files, synchronous import, SHA-256 idempotency, batch status with row errors | V4 | Amended by ADR-V6-6 (asynchronous transport, same `importBatch()`) |
| ADR-#69 | Verdicts come only from the last imported snapshot; 3 states plus `dataStatus` | V4 | Accepted. Amended by ADR-V6-4 (precomputed) |
| ADR-#70 | API Gateway HTTP API with a Cognito JWT authorizer; group checks in the Lambda | V4 | Accepted |
| ADR-#71 | One Lambda with an internal router | V4 | Amended by ADR-V6-7 (separate import worker). V7 adds a `maintenance` function |
| ADR-#72 | RDS publicly accessible, behind a restricted security group, for DBeaver loading | V4 | Superseded by ADR-V5-3 |
| ADR-#73 | No Multi-AZ; automated backups, PITR and a weekly `pg_dump` | V4 | Accepted. Finalised by ADR-V7-7 |
| ADR-#74 | DB password in a Lambda environment variable instead of runtime Secrets Manager | V4 | Superseded by ADR-V5-5 |
| ADR-#75 | Identity by Cognito-verified email, matched to the registrar roster | V4 | Accepted |
| ADR-#76 | Q&A without an LLM: curated FAQ with keyword matching plus course matches | V4 | Accepted. Extended by ADR-V7-3 |
| ADR-#77 | Audit through Postgres triggers into an append-only log; optimistic locking (409) | V4 | Accepted. Strengthened by ADR-V7-6 |
| ADR-#78 | Client-side availability: timeouts, GET retry with backoff, last-good data, clear error messages | V4 | Accepted. Extended by ADR-V6-5 |
| ADR-V5-1 | AWS SAM (CloudFormation) for IaC, every function using `LabRole` | V5 | Proposed |
| ADR-V5-2 | Four stacks split by lifecycle (web, auth, data, app) | V5 | Proposed |
| ADR-V5-3 | Private RDS + `db-admin` Lambda + break-glass parameter | V5 | Proposed |
| ADR-V5-4 | Numbered SQL migrations with checksums, run by a small runner | V5 | Proposed |
| ADR-V5-5 | DB password generated in Secrets Manager, resolved at deploy time | V5 | Proposed (fallback: `NoEcho` parameter) |
| ADR-V5-6 | Deploy from CloudShell; GitHub Actions runs CI only | V5 | Proposed |
| ADR-V5-7 | CI with a Postgres service container | V5 | Proposed |
| ADR-V5-8 | Frontend config generated from stack outputs | V5 | Proposed |
| ADR-V6-1 | Measure two critical paths with k6 and CloudWatch under a fixed protocol | V6 | Proposed |
| ADR-V6-2 | esbuild bundle (kept only if init improves) | V6 | Proposed |
| ADR-V6-3 | Lambda memory and architecture from a measured sweep | V6 | Proposed |
| ADR-V6-4 | Precompute `graduation_results`, keyed by batch and requirement version | V6 | Proposed |
| ADR-V6-5 | Browser and Lambda-memory caching (no CDN) | V6 | Proposed |
| ADR-V6-6 | Asynchronous import through S3 events with a DLQ | V6 | Proposed (adopted if the baseline justifies it) |
| ADR-V6-7 | One API function; separate import worker | V6 | Proposed |
| ADR-V6-8 | Pool size 1 and concurrency caps instead of RDS Proxy | V6 | Proposed |
| ADR-V7-1 | Usage events stored in PostgreSQL | V7 | Proposed |
| ADR-V7-2 | Usage data carries no identity; count ≥ 3; 180-day retention | V7 | Proposed |
| ADR-V7-3 | Answers through a reference link, not email | V7 | Proposed |
| ADR-V7-4 | EventBridge rules (not Scheduler); alerts through EMF metrics | V7 | Proposed |
| ADR-V7-5 | CSP through a `<meta>` tag | V7 | Proposed |
| ADR-V7-6 | Database roles as the least-privilege boundary | V7 | Proposed |
| ADR-V7-7 | PITR + off-account dump + IaC rebuild; single-AZ accepted | V7 | Proposed |
| ADR-V7-8 | Personal-data access traced through API access logs | V7 | Proposed |

The full text of each ADR is in its version's architecture document: `document/v4/architecture-v4.md`, `document/v5/architecture-v5.md`, `document/v6/architecture-v6.md`, and section 8 of this file.

## 10. Learner Lab constraints and the production path

| Learner Lab constraint | Compromise in this system | What a production deployment would use |
|---|---|---|
| No CloudFront | S3 REST endpoint over HTTPS; explicit `.html` links; CSP through `<meta>`; browser caching only | CloudFront with Origin Access Control on a private bucket, a response-headers policy (CSP, HSTS, `frame-ancestors`), edge caching, AWS WAF |
| Only `LabRole`; no IAM role creation | Every function shares one broad role; least privilege enforced in the database; no Scheduler, Step Functions, Power Tuning or CDK bootstrap | Per-function IAM roles; GitHub OIDC deploy role; EventBridge Scheduler and Step Functions where useful |
| No Multi-AZ | Single-AZ RDS with backups, PITR and an off-account dump | Multi-AZ RDS, or Aurora Serverless v2 for the end-of-term peak |
| Session credentials expire (≤ 4 h) | Deploys from CloudShell, started by hand | CD pipeline on merge, using OIDC |
| $50 credit; RDS billed after End Lab; account wiped when the credit runs out | Stop RDS outside use; weekly off-account dump; IaC rebuild | Budgets and alerts; cross-account backup vault |
| NAT and interface endpoints too costly for the credit | Secrets resolved at deploy time; alerts through metrics; no outbound calls from inside the VPC | Secrets Manager runtime fetch with rotation; SES notifications; VPC endpoints |
| No real registrar integration | Staff upload CSV exports, through a presigned S3 upload | Registrar pushes signed files over SFTP (Transfer Family) or a registrar API, into the same `importBatch()` |
| Accounts created by an admin | Cognito user pool with verified emails | Federation with the university identity provider (SAML or OIDC) |

## 11. Cost note

Monthly running cost stays around **$16–17** in us-east-1 if RDS runs 24/7, and drops close to the storage cost (≈ $3–4) when RDS is stopped outside use. RDS accounts for roughly 90 % of it. Every service added in V5–V7 costs under a dollar a month: Secrets Manager, SQS, EventBridge rules, the S3 gateway endpoint and a few alarms. The expensive building blocks that the constraints would otherwise push us toward were avoided deliberately (section 7.4). V7-09 records the measured credit use per version.

## 12. Evidence collected for V7

- FR9: the statistics page with real usage from V7 testing; unit tests for normalisation and the threshold; the measured cost of recording.
- Q&A: a question answered and promoted to the FAQ, then found by search; audit rows for the FAQ change.
- Scheduled jobs: manual and scheduled runs, the staleness alarm email, purge counts.
- Security: the review document; CSP on every page (no console violations); a forbidden statement failing for each DB role; `npm audit` output.
- Recovery: the PITR restore and off-account restore drills, with measured RTO and RPO against targets.
- Final user test results compared with V4.
- The traceability table (section 5) linking each FR to code, tests and issues.

## 13. Related issues

V7-01 – V7-11 in `document/plan/issues-v4-v7.md`. V7-07 closes #46.
