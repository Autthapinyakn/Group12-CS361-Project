# Architecture V4 — Graduation Verification, External Data, Scale & Availability

Group 12 · CS361 · Curriculum Information & Graduation Verification System

| | |
|---|---|
| Version requirement | Verify graduation status from registrar data; design the data exchange with an external system; keep working when external data or channels are not ready (TC1 student, TC2 instructor/staff); user testing with at least 3 real users in at least 2 roles |
| Theme | Scale & Availability |
| Due | Mon 2 Nov 2026 |
| Status | **Implemented** (code in `backend/`, `db/`, `frontend/`); deployment follows `document/deploy/deploy-learner-lab.md` |
| Issues | #67 – #109 in `document/plan/issues-v4-v7.md` |
| Related | ER diagram `document/er/er-diagram-v1-v7.mmd`, CSV contract `document/v4/registrar-csv-contract.md`, code review `document/v4/code-review-v4.md` |

## 1. Summary

V4 turns the V3 prototype (public read-only catalogue, mock graduation pages) into a working system:

- **Graduation verification from registrar data (FR4, FR5).** Staff import the registrar's CSV export. A pure audit engine checks every rule of the 2566 curriculum (มคอ.2): 123 credits, GPAX ≥ 2.00, at most 16 regular semesters, no outstanding debt, normal academic status, every requirement category, minimum-grade and minimum-average rules. The result has three states: `ELIGIBLE`, `NOT_ELIGIBLE`, `INCOMPLETE_DATA`.
- **External data exchange (FR6).** Batch CSV, idempotent by SHA-256, validated per student, recorded per batch (`applied` / `partial` / `failed`). A bad file never overwrites good data.
- **Availability when the outside world is not ready (TC1, TC2).** The audit always reads the last good snapshot, says exactly how old it is and which terms are missing, and only says "incomplete" when the missing data could change the answer. Public pages fall back to the last copy in the browser when the API is down.
- **Real access control (FR3–FR8).** Cognito groups `student`, `instructor`, `staff`, `coordinator`; the API Gateway JWT authorizer verifies tokens; the Lambda checks roles and data scope on every request.
- **Curriculum editing with an audit trail (FR7, FR8).** Optimistic locking returns HTTP 409 on concurrent edits; Postgres triggers write an append-only log for every change, including changes made directly in the database.
- **Q&A without an LLM (FR2).** Curated FAQ with keyword matching, related courses, and a form for unanswered questions.

## 2. Context and constraints

| Constraint | Effect on the design |
|---|---|
| AWS Academy Learner Lab: only `LabRole`, no IAM role creation | Every Lambda uses `LabRole`; no CDK (bootstrap creates roles); no Cognito SMS/MFA (needs a role) |
| No CloudFront in Learner Lab | Frontend is served from the **S3 REST endpoint over HTTPS** (ADR-1) |
| No Multi-AZ RDS | Single-AZ with automated backups and PITR, plus weekly `pg_dump` (ADR-7) |
| $50 credit; RDS keeps billing after "End Lab"; budget exhaustion wipes the account | Smallest RDS class, stop RDS when idle, cost table in §9 |
| 4-hour sessions, credentials rotate | No CI deployment in V4; deploy by hand following the guide, automated in V5 |
| The registrar has no API; data changes once per term; personal data | Batch file exchange, not live calls (ADR-2) |
| Solo developer, weekly deadlines | One Lambda with an internal router (ADR-5); local Docker environment to avoid spending credit |

## 3. Requirement traceability

| Requirement | Page | API | Tables | Tests |
|---|---|---|---|---|
| FR1 public curriculum, plans, courses, prerequisites, graduation conditions | `courses.html`, `program.html`, `about-cs.html` | `GET /courses`, `/curricula`, `/curriculum/{id}`, `/electives`, `/requirements` | curriculum tables, `grad_requirement_*` | manual, role matrix |
| FR2 Q&A | `qa.html` | `GET /qa/search`, `POST /qa/questions` | `faq_entries`, `questions` | manual |
| FR3 sign-in with roles | `login.html`, `layout.js` | JWT authorizer, `GET /me` | `users` | `auth.test.ts` |
| FR4 student checks own status (TC1) | `graduation-requirements.html` | `GET /graduation/me` | `students`, `student_course_records` | `graduationAudit.test.ts` (9 students + unconfigured-curriculum case) |
| FR5 instructor/staff check students (TC2) | `graduation-status.html` | `GET /graduation/students`, `/graduation/students/{code}` | same | role matrix, 403 for non-advisees |
| FR6 registrar exchange | `registrar-import.html` | `POST/GET /registrar/imports` | `registrar_import_batches` | `registrarCsv.test.ts`, failure tests |
| FR7 curriculum editing | `curriculum-edit.html` | `POST/PUT/DELETE /curriculum/{id}/entries` | `curriculum_courses`, `courses` | 409 test |
| FR8 change history | `curriculum-edit.html` | `GET /audit/curriculum-changes` | `curriculum_edit_log` | trigger test (API and DB edits) |
| FR9 usage statistics | — | — | — | **V7** |

## 4. Architecture diagram

```mermaid
flowchart LR
  U["Browser<br/>(guest, student, instructor,<br/>staff, coordinator)"]
  REG["Registrar system<br/>(external, no API)"]

  U -- "HTTPS GET pages" --> S3W["S3 bucket via REST endpoint (HTTPS)<br/>static HTML/CSS/JS<br/>config.js"]
  U -- "Hosted UI, code + PKCE" --> COG["Cognito user pool<br/>groups: student, instructor,<br/>staff, coordinator"]
  U -- "HTTPS JSON<br/>Bearer ID token" --> API["API Gateway HTTP API<br/>JWT authorizer on private routes<br/>stage throttling, CORS allow-list"]
  REG -. "CSV export each term<br/>(handed to staff)" .-> U

  subgraph VPC["Default VPC"]
    L["Lambda api (Node.js 22, LabRole)<br/>router, role + scope checks,<br/>audit engine, CSV import"]
    RDS[("RDS PostgreSQL 16<br/>single-AZ, TLS, backups + PITR<br/>audit triggers")]
    L -- "TLS, pool max 1" --> RDS
  end
  API --> L
  COG -. "JWKS (token signature)" .-> API

  L -. "JSON logs" .-> CW["CloudWatch Logs<br/>alarms: 5xx, Lambda errors,<br/>RDS CPU / storage"]
  CW --> SNS["SNS topic<br/>email to developer"]
  DEV["Developer (DBeaver)"] -- "TLS, own /32 only" --> RDS
```

## 5. Components

| Component | Responsibility | AWS service / file | Notes |
|---|---|---|---|
| Static site | Pages and client logic | S3 bucket, REST endpoint HTTPS; `frontend/` | `config.js` holds the API URL and Cognito IDs; no build step |
| Shared client modules | Layout, API client (timeout, retry, last-good cache), auth (PKCE), audit renderer | `layout.js`, `api.js`, `auth.js`, `gradAudit.js`, `ui.js` | API data is inserted with `textContent` only (no `innerHTML`) |
| Identity | Sign-in, groups | Cognito user pool, Hosted UI, public app client | ID token carries `email`, `email_verified`, `cognito:groups` |
| API | Routing, token verification, throttling, CORS | API Gateway HTTP API, JWT authorizer | Public routes have no authorizer; private routes require a valid ID token |
| `api` Lambda | Single handler with an internal router | `backend/src/functions/api.ts` | Role checks in `lib/auth.ts`; one structured log line per request |
| Audit engine | Graduation rules as a pure function | `backend/src/domain/graduationAudit.ts` | No I/O; unit-tested with 9 synthetic students |
| CSV parser | Registrar contract validation | `backend/src/domain/registrarCsv.ts` | Rejects a whole student when any of their rows is invalid |
| Database | System of record, audit trail | RDS PostgreSQL; `db/migration_v4.sql` | Triggers for audit log and append-only protection |
| Monitoring | Detection | CloudWatch alarms → SNS email | `/health` checks the DB connection |

## 6. Main data flows

### 6.1 Student checks graduation status (FR4, TC1)

```mermaid
sequenceDiagram
  autonumber
  actor S as Student
  participant P as graduation-requirements.html
  participant C as Cognito
  participant A as HTTP API (JWT authorizer)
  participant L as Lambda api
  participant DB as RDS
  S->>P: open page
  P->>C: (if signed out) Hosted UI, code + PKCE
  C-->>P: ID token (email, groups)
  P->>A: GET /graduation/me, Bearer ID token
  A->>A: verify signature, issuer, audience, expiry
  A->>L: event + JWT claims
  L->>L: require group "student" and verified email
  L->>DB: find student by lower(email)
  alt no registrar record
    L-->>P: 404 student_record_not_found + latest import term
    P-->>S: "no registrar data for this account yet" + who to contact
  else record found
    L->>DB: requirements tree + course records (last snapshot)
    L->>L: auditGraduation(rules, student, records, now)
    L-->>P: verdict, dataStatus, summary, checks, categories
    P-->>S: verdict, data freshness, unmet conditions first, category tree
  end
```

### 6.2 Registrar import (FR6)

```mermaid
sequenceDiagram
  autonumber
  actor St as Staff
  participant P as registrar-import.html
  participant L as Lambda api
  participant DB as RDS
  St->>P: choose CSV, "as of" term
  P->>P: read file as text, check header, preview row count
  P->>L: POST /registrar/imports {csv, asOfYear, asOfSemester}
  L->>L: sha256(csv)
  L->>DB: batch with same sha256 not failed?
  alt duplicate
    L-->>P: 409 duplicate + earlier batch
  else new file
    L->>L: parse + validate (structure, rows, per-student consistency)
    alt nothing valid
      L->>DB: insert batch status=failed + errors
      L-->>P: 422 failed (existing data untouched)
    else some or all valid
      L->>DB: BEGIN
      L->>DB: insert batch (applied or partial)
      loop each valid student
        L->>DB: skip if DB holds newer data for this student
        L->>DB: upsert student, replace all course records
      end
      L->>DB: COMMIT
      L-->>P: 201 batch summary + row errors
    end
  end
```

### 6.3 Curriculum edit and audit (FR7, FR8)

1. The coordinator edits an entry; the page sends the `version` it loaded.
2. The Lambda opens a transaction and calls `set_config('app.actor_email', …, true)` and `app.actor_role`.
3. `UPDATE … WHERE version = $loaded` — zero rows means someone else saved first → **409 `version_conflict`**; the page offers "load latest".
4. The `audit_curriculum_change()` trigger writes the old and new row, actor and `source = 'api'`. A change made in DBeaver has no actor setting and is logged with `source = 'db'`.
5. `forbid_audit_mutation()` rejects `UPDATE`, `DELETE` and `TRUNCATE` on the log.

## 7. Graduation rules (from มคอ.2 2566)

| Rule | Value | Check id |
|---|---|---|
| Total credits | ≥ 123 (unique passed courses) | `total_credits` |
| GPAX | ≥ 2.00 (registrar GPAX; computed only if missing) | `gpax` |
| Study duration | ≤ 16 regular semesters | `max_semesters` |
| Debt | `financial_status = clear` | `financial_status` |
| Status | `academic_status = normal` | `academic_status` |
| Categories | each category's own minimum, over passed courses mapped to it or its children | `category` |
| Minimum grade | CS101, CS102, CS111 ≥ C (best attempt) | `min_grade` |
| Minimum average | 8 core courses average ≥ 2.00 | `min_average` |

- A course can belong to several categories. This is why 2.1 requires 48 credits while its children add up to 54, and why every category is checked on its own rather than as the sum of its children.
- Plan-specific categories (2.1.3.1 project, 2.1.3.2 co-op) apply only to the student's plan; the other shows "not applicable".
- Free electives (category 3) are a catch-all: passed courses not counted elsewhere, excluding 100-level general-education codes (`TU1xx`, `EL1xx`, `LAS1xx`).
- Minors (category 4.x) are optional: progress is shown, they never block graduation.
- Grades: A–D and S pass; F, U, W do not; I and IP are pending. Retakes count credits once.

**Verdict logic.** Any `unknown` check → `INCOMPLETE_DATA`. No failures and something pending → `INCOMPLETE_DATA`. No failures and nothing pending → `ELIGIBLE`. Failures that could all be explained by missing data (missing terms, pending grades) → `INCOMPLETE_DATA`. Otherwise `NOT_ELIGIBLE`. A missing term is a regular term after enrolment with no records while the registrar reports more enrolled semesters than terms with records.

## 8. Architecture decisions (ADRs)

Each ADR lists the decision, the options considered and the trade-off accepted.

### ADR-1 Serve the frontend from the S3 REST endpoint over HTTPS

- **Context.** Cognito Hosted UI requires an HTTPS callback, and PKCE needs `crypto.subtle`, which browsers only expose in secure contexts. The V3 site used the S3 *website* endpoint, which is HTTP only. CloudFront is not available in Learner Lab.
- **Decision.** Serve the same bucket through `https://<bucket>.s3.us-east-1.amazonaws.com/index.html` with a public-read bucket policy.
- **Options.** (a) S3 website endpoint — no HTTPS, sign-in impossible. (b) CloudFront — not available. (c) Lambda Function URL serving files — HTTPS but costs invocations and adds code. (d) Amplify Hosting — needs a service role.
- **Trade-offs.** No index document (links name the file), no edge cache, no custom security headers (CSP `<meta>` in V7), bucket must be public-read. Accepted: the site holds no secrets; personal data only comes from the authenticated API.

### ADR-2 Exchange registrar data as batch CSV through a staff upload

- **Context.** The registrar has no API, data changes once per term, it is personal data, and the project must show behaviour when the external source is late or wrong.
- **Decision.** Staff upload the registrar's CSV export to `POST /registrar/imports`. The import is idempotent (SHA-256), validated per student, stored as a batch with status and row errors, and never replaces newer data with older data. The import logic (`importBatch()`) is transport-independent.
- **Options.** (a) Live calls to a registrar API on every request — couples availability to the registrar and does not exist. (b) SQL scripts in DBeaver — no validation, no history, no role check. (c) S3 drop + event-driven worker — better for big files, more moving parts.
- **Trade-offs.** Synchronous upload is bounded by API Gateway's 30 s timeout and 10 MB payload (the API enforces 5 MB to stay inside Lambda's 6 MB). The sample term (366 rows) imports in well under a second locally. V6 moves to (c) if measurements show the limit is close.

### ADR-3 Audit from the last imported snapshot with a three-state verdict

- **Decision.** The audit reads only the database snapshot, never the registrar. It returns `ELIGIBLE`, `NOT_ELIGIBLE` or `INCOMPLETE_DATA` plus `dataStatus` (as-of term, import time, expected latest term, stale flag, missing terms, pending courses).
- **Why.** A registrar outage cannot break graduation checks; users always see how old the data is (TC1, TC2). A two-state answer would either hide missing data ("not eligible") or overstate it.
- **Trade-off.** Results can be up to one term old by design; the page says so.

### ADR-4 HTTP API with a JWT authorizer; role checks in the Lambda

- **Decision.** API Gateway HTTP API with a Cognito JWT authorizer on private routes. The frontend sends the **ID token** (it carries `email` and `cognito:groups`). The authorizer only checks the token; the Lambda checks the group and the data scope (own record, advisees, all).
- **Options.** REST API with a Cognito authorizer (more expensive, more configuration); Lambda authorizer (more code, more latency).
- **Trade-off.** Authorization logic is in application code, so it is unit-tested (`auth.test.ts`) and covered by the role matrix. Group names must match exactly (`student`, `instructor`, `staff`, `coordinator`).

### ADR-5 One Lambda with an internal router

- **Decision.** One function, one deployment package (900 KB), routes defined in `functions/api.ts`.
- **Why.** One place to configure VPC, environment and permissions by hand in V4; fewer cold-start pools; the route table is code and testable.
- **Trade-off.** All routes share memory, timeout and concurrency. V6 can split the import path if measurements justify it.
- **Connections.** `pg` pool `max: 1` per execution environment, so open connections ≤ Lambda concurrency. Reserved concurrency (e.g. 20) keeps that below the RDS connection limit.

### ADR-6 RDS reachable from the developer's IP during V4

- **Decision.** RDS is publicly accessible, but its security group admits only the Lambda security group and the developer's `/32`. TLS is required (CA bundle in the package, `rejectUnauthorized`).
- **Why.** Requirements mapping, seeds and test data are loaded with DBeaver throughout the week; a bastion or SSM tunnel costs time and money.
- **Trade-off.** Larger attack surface and a public IPv4 charge. **V5 makes RDS private** and runs migrations from a Lambda in the VPC.

### ADR-7 Single-AZ database with backups instead of Multi-AZ

- **Decision.** Single-AZ `db.t4g.micro` (or `db.t3.micro`), automated backups 7 days with PITR, and a weekly `pg_dump` kept outside AWS (budget exhaustion deletes the account).
- **Targets.** RPO ≤ 5 minutes for AZ-level failures (PITR), ≤ 7 days for account loss (weekly dump). RTO about 30–60 minutes (restore + update Lambda environment).
- **Why.** Multi-AZ is not allowed in Learner Lab and doubles cost. The system is read-mostly and a short outage of the graduation check is acceptable; public pages keep working from the browser cache.

### ADR-8 Database password in Lambda environment variables

- **Decision.** `DATABASE_URL` in the Lambda environment (encrypted at rest with the AWS-managed KMS key).
- **Options.** Secrets Manager — a Lambda in a VPC needs a NAT gateway (~$32/month) or an interface endpoint (~$7/month) to reach it.
- **Trade-off.** Anyone with console access to the function can read the password. V5 has CloudFormation resolve the secret at deploy time.

### ADR-9 Identity by verified email matched to the registrar roster

- **Decision.** The registrar CSV carries `email` (student) and `advisor_email`. A student sees the record whose email equals their verified Cognito email; an instructor sees students whose `advisor_email` equals theirs; staff see everyone. Permissions are the union of the user's groups.
- **Why.** No custom attributes or ID mapping table to maintain; registrar data can arrive before the student ever signs in (the V3 `students` table keyed by `user_id` made that impossible).
- **Trade-off.** Email changes must come through the registrar file. Unverified emails are rejected.

### ADR-10 Q&A by curated FAQ and keyword containment, not an LLM

- **Decision.** FAQ entries with keyword lists; a question matches when keywords appear inside it (Thai has no spaces, so tokenising is unreliable); course codes and names in the question surface courses; unanswered questions are stored.
- **Options.** `pg_trgm` similarity (poor on short Thai keywords), an LLM (cost, hallucination risk on official rules, availability in the lab).
- **Trade-off.** Coverage depends on curation; V7 adds the answer workflow and uses stored questions to improve the FAQ.

### ADR-11 Audit trail with Postgres triggers and optimistic locking

- **Decision.** Triggers on the seven curriculum tables write old and new values, actor (from `app.actor_*` set by the API) and source. The log is append-only (trigger rejects UPDATE/DELETE/TRUNCATE). Editable rows carry `version`; stale writes get 409.
- **Why.** Captures changes from every path, including DBeaver; cannot be forgotten in a new endpoint.
- **Trade-off.** Logic in the database is less visible; documented here and in the migration.

### ADR-12 Client-side availability measures

- **Decision.** Every fetch has a timeout; GETs retry with exponential backoff on network errors, 429, 502–504; public GETs keep a last-good copy in `localStorage` and show it with a "stale data" banner during an outage; every status has a Thai message; `/health` checks the DB; CloudWatch alarms email the developer.
- **Not cached.** Personal data (graduation results) is never cached in the browser.

## 9. Cost (us-east-1, approximate)

| Item | Unit price | Running 24 h | Notes |
|---|---|---|---|
| RDS `db.t4g.micro` single-AZ | ~$0.016/h | ~$0.38/day | Stop when idle; it restarts by itself after 7 days |
| RDS storage 20 GB gp3 | ~$0.08/GB-month | ~$0.05/day | Charged while stopped |
| Public IPv4 on RDS | $0.005/h | $0.12/day | Removed in V5 |
| Lambda, API Gateway, S3, Cognito, CloudWatch | free tier / cents | < $0.05/day | At test-scale traffic |
| **Total** | | **≈ $0.60/day** | ≈ $18/month if never stopped; well within $50 if RDS is stopped between sessions |

## 10. Security summary

- Tokens: authorization code + PKCE, `state` check, ID token in `sessionStorage` (cleared on expiry), no client secret.
- API: JWT authorizer, exact group names, verified email required, data scope checked per request, CORS allow-list (`ALLOWED_ORIGINS`), stage throttling.
- Data: TLS to RDS with CA verification, least data in logs (no tokens, no CSV contents), personal responses sent with `Cache-Control: no-store`.
- Frontend: API data rendered with `textContent`; FAQ links restricted to pages of this site.
- Known gaps (later versions): public RDS endpoint (V5), password in environment (V5), no CSP header (V7), no per-user rate limit (V7).

## 11. Out of scope for V4

FR9 usage statistics, Q&A answer workflow, infrastructure as code, asynchronous import, precomputed results, k6 tuning beyond a baseline. See `document/v5`–`v7`.
