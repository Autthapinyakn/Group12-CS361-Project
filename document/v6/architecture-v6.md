# Architecture V6 — Performance & Cost

Group 12 · CS361 · Curriculum Information & Graduation Verification System

| | |
|---|---|
| Version requirement | Choose at least one critical path, measure it, identify the bottleneck, improve it with before/after evidence, and consider the cost impact |
| Due | Mon 16 Nov 2026, 23:59 |
| Status | **Proposed.** The method and hypotheses are fixed now. Every number marked *TBD* comes from V6-02 (baseline) and V6-08 (after) |
| Builds on | `document/v5/architecture-v5.md` (IaC stacks, private RDS, CloudShell deploy) and the V4 runtime design |
| Issues | V6-01 – V6-09 in `document/plan/issues-v4-v7.md` |

## 1. Summary

V6 treats performance as an experiment. First it builds measurement that can be repeated exactly; then it measures two critical paths; then it changes only what the numbers justify. A change that does not improve its metric is reverted, and the result is still recorded.

The two critical paths are the graduation check and the registrar import (section 2).

**Candidate changes**, each with a hypothesis it must prove:
- bundle with esbuild;
- choose Lambda memory and CPU architecture from a measured sweep;
- precompute graduation results at import time (`graduation_results`);
- HTTP caching with `Cache-Control` and `ETag`, plus a warm in-memory cache;
- move the import to an asynchronous S3 pipeline with a dead-letter queue.

**Cost.** Each change is costed per 1,000 requests and per month. The model shows that RDS dominates the bill, so the main cost benefit of better performance is staying on the smallest database instance as load grows.

### Baseline carried forward (V4 + V5)

- The frontend is served from the S3 HTTPS REST endpoint; there is no CloudFront.
- The API is an API Gateway HTTP API with a Cognito JWT authorizer.
- One `api` Lambda with an internal router runs in the VPC, with a pool of one connection per environment. RDS PostgreSQL is single-AZ and private.
- `POST /registrar/imports` is synchronous.
- The graduation verdict has three states and is computed on every read.
- The audit log is written by Postgres triggers.
- Everything is deployed by SAM from CloudShell, using `LabRole` only.

## 2. Critical paths

| Path | Who and when | Why it is critical | Metrics | Initial targets (revised after baseline) |
|---|---|---|---|---|
| **A. Graduation check:** `GET /graduation/me`, `GET /graduation/students/{studentCode}` | Every student and advisor, with a peak at the end of term and before graduation applications | The main user-facing function (FR4/FR5, TC1/TC2). It evaluates the full requirement tree on every request: several queries plus CPU | p50, p95 and p99 latency; error rate; cold-start `Init Duration`; DB time share; RDS CPU and connections | Warm p95 < 300 ms at 20 requests/s; cold-start init < 400 ms; errors < 1 % (excluding intended 429s) |
| **B. Registrar import:** `POST /registrar/imports` | Staff, once per term, with large files | The external-data boundary (FR6). The synchronous path is capped by API Gateway's 30-second timeout and Lambda's 6 MB payload. A failure here leaves every verdict stale | End-to-end time against row count; largest file that succeeds; DB write time; behaviour on failure | No timeouts at any realistic size; 50,000 rows imported in < 60 s; failures recoverable without data loss |

Course search was also considered. It is read-only, served by indexed catalogue queries, and cacheable, so it is a weaker bottleneck candidate. It still benefits from the caching change (ADR-V6-5).

## 3. What changed from V5

| Area | V5 | V6 | Why |
|---|---|---|---|
| Measurement | k6 baseline from V4 only | Dataset generator, k6 scenarios, CloudWatch dashboard in the template, saved Logs Insights queries, written protocol | Before/after evidence must be repeatable |
| Packaging | `tsc` output plus production `node_modules` | esbuild single-file bundle for each function | Smaller package and faster cold start (kept only if measured) |
| Lambda sizing | V4 memory, x86_64 | Memory and architecture chosen from a sweep (x86_64 against arm64) | Cost against latency, from data |
| Graduation read path | Computed on every request | Read from `graduation_results` when fresh; recomputed and saved when stale | Removes repeated computation from the hot path |
| HTTP caching | None | `Cache-Control` and `ETag` on public GETs; long-lived versioned CSS/JS on S3; warm in-memory cache in the Lambda | No CDN available, so the browser and Lambda memory are the caches |
| Registrar import | Synchronous upload through the API | Presigned upload to a private S3 bucket → S3 event → `import-worker` Lambda → DLQ on failure | Removes the 30 s / 6 MB ceiling and makes failures recoverable |
| New resources | — | Imports bucket, `import-worker` Lambda, SQS DLQ, S3 gateway VPC endpoint, dashboard | |
| New table | — | `graduation_results`, plus a requirements version counter on each curriculum | Precompute |
| Batch statuses | `applied`, `partial`, `failed` | Adds `pending` and `processing` | Asynchronous progress |

## 4. Architecture diagram

```mermaid
flowchart LR
  U["Browser"] -- "HTTPS" --> S3W["S3 site bucket<br/>HTML no-cache,<br/>versioned CSS/JS immutable"]
  U -- "Hosted UI + PKCE" --> COG["Cognito user pool"]
  U -- "HTTPS + ID token<br/>public GETs with ETag" --> API["API Gateway HTTP API<br/>JWT authorizer, throttling"]
  U -- "presigned POST, CSV" --> S3I["S3 imports bucket<br/>private, SSE-S3,<br/>30-day lifecycle"]
  API --> L["Lambda api<br/>esbuild bundle,<br/>memory/arch from sweep,<br/>warm in-memory cache"]
  subgraph VPC["Default VPC"]
    L -- "TLS" --> RDS[("RDS PostgreSQL<br/>+ graduation_results")]
    W["Lambda import-worker<br/>long timeout,<br/>reuses importBatch()"] -- "TLS" --> RDS
    GWE["S3 gateway endpoint<br/>(free)"]
  end
  S3I -- "ObjectCreated, async invoke" --> W
  W -- "GetObject" --> GWE
  GWE --> S3I
  W -. "failed after retries" .-> DLQ["SQS dead-letter queue"]
  L -. "logs, timings" .-> CW["CloudWatch dashboard<br/>Logs Insights, alarms"]
  W -. "logs" .-> CW
  DLQ -. "queue depth alarm" .-> CW
  CW --> SNS["SNS email"]
  K6["k6 load generator<br/>developer laptop"] -- "test load" --> API
```

## 5. Components

| Component | Purpose | AWS service | Change in V6 |
|---|---|---|---|
| Site bucket | Static frontend | S3 REST endpoint (HTTPS) | Per-type `Cache-Control`; CSS/JS URLs carry the build SHA |
| HTTP API | Routing, JWT, throttling | API Gateway HTTP API | New route `GET /registrar/imports/{id}`; `POST /registrar/imports` now returns a presigned POST |
| `api` function | Router, role checks, read path | Lambda (`LabRole`, VPC) | esbuild bundle; memory and architecture from the sweep; requirement tree and catalogue cached in module scope with a TTL and a version check; reads `graduation_results` |
| `import-worker` function | Parses and applies registrar files; precomputes results | Lambda (`LabRole`, VPC, timeout up to 15 min) | **New.** Triggered by S3 `ObjectCreated` |
| Imports bucket | Short-lived storage of raw registrar files (personal data) | S3, private, SSE-S3, lifecycle 30 days | **New** |
| S3 gateway endpoint | Lets the in-VPC worker read S3 without NAT | VPC gateway endpoint | **New**, no charge |
| Dead-letter queue | Holds import events that failed after Lambda's asynchronous retries | SQS | **New** |
| Database | System of record | RDS PostgreSQL, single-AZ, private | `graduation_results` table; requirements version counter |
| Dashboard and queries | Measurement evidence | CloudWatch dashboard, Logs Insights | **New**, defined in the `app` stack |
| Load generator | Repeatable load | k6, on the developer laptop | Scenarios for both paths |

## 6. Main data flows

### 6.1 Graduation check (path A) after V6

```mermaid
sequenceDiagram
  autonumber
  participant B as Browser
  participant API as HTTP API
  participant L as Lambda api (warm)
  participant DB as RDS PostgreSQL
  B->>API: GET /graduation/me (ID token)
  API->>L: invoke with JWT claims
  L->>L: role check, then requirement tree from memory cache (TTL + version)
  L->>DB: SELECT result FROM graduation_results WHERE student_code = $1
  alt stored row matches latest batch and requirements_version
    L-->>B: 200 stored result (Cache-Control no-store)
  else missing or stale
    L->>DB: load student + course records
    L->>L: run graduation engine (pure function)
    L->>DB: UPSERT graduation_results
    L-->>B: 200 fresh result
  end
```

Correctness does not depend on the cache: a stale row is detected by its batch ID and requirements version, never by age.

### 6.2 Registrar import (path B) after V6

```mermaid
sequenceDiagram
  autonumber
  actor Staff
  participant Web as registrar-import.html
  participant API as HTTP API + Lambda api
  participant S3 as S3 imports bucket
  participant W as Lambda import-worker
  participant DB as RDS PostgreSQL
  participant DLQ as SQS DLQ
  Staff->>Web: choose CSV and as-of term
  Web->>Web: SHA-256 in the browser (crypto.subtle)
  Web->>API: POST /registrar/imports {fileName, size, sha256, term}
  API->>DB: duplicate check, insert batch (pending)
  API-->>Web: 202 {batchId, presigned POST, max 5 min, size limit}
  Web->>S3: upload object imports/{batchId}.csv
  S3-)W: ObjectCreated event (asynchronous invoke)
  W->>S3: GetObject through the gateway endpoint
  W->>W: recompute SHA-256 (the browser value is not trusted)
  W->>DB: importBatch() in one transaction + precompute graduation_results
  W->>DB: batch status applied / partial / failed
  alt worker still failing after retries
    W--)DLQ: event moved to the DLQ
    Note over DLQ: queue-depth alarm sends an SNS email, then redrive after the fix
  end
  loop every few seconds until final status
    Web->>API: GET /registrar/imports/{batchId}
    API-->>Web: status, counts, row errors
  end
```

The browser can compute the SHA-256 because ADR-#67 serves the site over HTTPS, which makes `crypto.subtle` available.

### 6.3 Measurement flow

1. `deploy.sh` deploys the version under test, and the git SHA is recorded.
2. The dataset generator loads 300 or 2,000 students through the normal import path.
3. Warm-up: 2 minutes at a low rate. Then each k6 scenario runs three times.
4. Cold starts are forced by updating an environment variable before the cold-start scenario.
5. Results are exported from k6, the CloudWatch dashboard and Logs Insights into one table, reporting the median of three runs.

## 7. Measurement protocol and results template

**Metrics and sources**

| Metric | Source |
|---|---|
| Client latency p50, p95, p99; error and 429 rates | k6 summary |
| `Duration` and `ConcurrentExecutions` per function; `Errors`; `Throttles` | CloudWatch Lambda metrics |
| Cold-start rate and `Init Duration` | Logs Insights on `REPORT` lines (`@initDuration`) |
| DB time against compute time per request | Timing log behind a flag (V6-01) |
| `Latency` and `IntegrationLatency` | API Gateway metrics |
| `CPUUtilization`, `DatabaseConnections`, `ReadIOPS`, `FreeableMemory` | RDS metrics |
| Package size | Zip file size |
| Import time against rows; largest successful file | Batch timestamps + k6 |

**Results template.** V6-02 fills the "Before" columns and V6-08 the "After" columns.

| Metric | Before | After | Change |
|---|---|---|---|
| Package size (MB) | *TBD* (#78 baseline) | *TBD* | |
| Cold-start `Init Duration` p50 / p95 (ms) | *TBD* | *TBD* | |
| Path A warm p50 / p95 / p99 at 20 req/s (ms) | *TBD* | *TBD* | |
| Path A DB queries per request | *TBD* | 1 (when fresh) | |
| Path A RDS CPU at 20 req/s (%) | *TBD* | *TBD* | |
| Path B time for 10k / 50k rows (s) | *TBD* | *TBD* | |
| Path B largest successful file | *TBD* (sync limit) | *TBD* | |
| Cost per 1,000 path-A requests (USD) | *TBD* | *TBD* | |

**Hypotheses**

| Change | Hypothesis | Metric that decides | Keep if |
|---|---|---|---|
| esbuild bundle | A smaller package loads and initialises faster | `Init Duration` p50/p95 over ≥ 20 cold starts | Init improves by ≥ 20 % with no test failures |
| Memory/arch sweep | More memory means more CPU, so a shorter duration; arm64 lowers the price per GB-s | Duration p95 and cost per 1k for each configuration | Picks the cheapest configuration within the latency target |
| Precompute | Path A becomes one indexed read | Path A p95, RDS CPU, queries per request | p95 and RDS CPU drop, and the consistency check shows 0 differences |
| HTTP + warm cache | Repeat page views make fewer API calls; warm Lambdas skip catalogue queries | Requests per page view, cache hit rate, path A p95 | Fewer requests, with no correctness issue inside the TTL |
| Async import | Removes the 30 s / 6 MB ceiling; failures land in the DLQ | Largest successful file; failure recovery | 10× the synchronous limit imports; redrive works |

## 8. Architecture decision records

### ADR-V6-1 · Measure two critical paths with k6 and CloudWatch, under a fixed protocol

- **Context.** V6 is graded on before/after evidence, and single runs on a shared Learner Lab account are noisy.
- **Decision.** k6 drives the load from the developer laptop, so the numbers include real network latency. Server-side numbers come from CloudWatch metrics and Logs Insights. Each scenario runs three times, the median is reported, and warm and cold results are kept separate.
- **Alternatives considered.**
  - *Apache JMeter:* heavier, and its scenarios are harder to keep in git.
  - *Artillery:* comparable to k6, but we already have the V4 k6 scripts.
  - *Running k6 inside AWS (EC2 or CloudShell):* removes laptop network noise, but costs credit and stops when the lab ends.
  - *AWS X-Ray tracing:* gives per-segment timing, but instrumenting `pg` adds SDK code, and its behaviour from a VPC Lambda in Learner Lab is unverified. A timing log behind a flag answers the same question (DB against compute time) more cheaply.
- **Trade-offs.** Laptop-generated load is limited by the laptop's network, which is acceptable at class-scale rates (up to 50 requests per second).
- **Consequences.** The dashboard and saved queries are part of the template, so the after-measurement uses exactly the same views.

### ADR-V6-2 · Bundle each function with esbuild

- **Context.** The V4 package ships `dist/` plus the whole production `node_modules`. Cold-start time grows with the code that must be loaded.
- **Decision.** esbuild produces a single minified file for each function (with optional sourcemaps). `@aws-sdk/*` stays external, because the runtime provides it, and `pg-native` is excluded. The change is kept only if `Init Duration` improves.
- **Alternatives considered**

| Option | For | Against | Verdict |
|---|---|---|---|
| Keep `tsc` + `node_modules` (V4) | Simple; easy stack traces | Larger package and slower init | Baseline |
| **esbuild bundle** | Smallest package; fast build; SAM supports it | Bundling can break dynamic `require`; needs sourcemaps for readable traces | **Chosen** (if measured) |
| Lambda layer for dependencies | Smaller function zip | Init still loads the same code; versioning overhead | Rejected |
| Provisioned concurrency | Removes cold starts entirely | ≈ $5.40 per month for each warm 512 MB environment, plus alias management; paying to hide the problem | Rejected at this scale |
| Lambda SnapStart | Would cut init | Not offered for the Node.js runtime at the time of writing | Not applicable |

- **Trade-offs.** Stack traces need sourcemaps, and the build step changes.
- **Consequences.** #78's package size is the "before" figure. CI builds the same bundle that deploys.

### ADR-V6-3 · Choose Lambda memory and CPU architecture from a measured sweep

- **Context.**
  - Lambda allocates CPU in proportion to memory, so more memory can shorten duration enough to cost the same or less.
  - arm64 (Graviton) costs about 20 % less per GB-second ($0.0000133334 against $0.0000166667).
  - AWS Lambda Power Tuning would automate the sweep, but it deploys a Step Functions state machine with its own IAM role, which Learner Lab does not allow.
- **Decision.** A script runs the path-A scenario at 256, 512, 1024 and 1536 MB, on both x86_64 and arm64. It picks the cheapest configuration that meets the latency target, and sets it in the template.
- **Alternatives considered.**
  - *Keep the V4 default:* no evidence behind it.
  - *Power Tuning:* blocked by the IAM constraint.
  - *Choosing by rule of thumb (for example "always 1024 MB"):* gives no cost evidence.
- **Trade-offs.** arm64 needs every dependency to be pure JavaScript or built for arm64. `pg` is pure JavaScript, so this holds today, but it must be rechecked whenever a dependency is added.
- **Consequences.** The memory and architecture choice is recorded with its table, and is repeated if the code changes significantly.

### ADR-V6-4 · Precompute graduation results at import time, and recompute on version mismatch

- **Context.** Path A evaluates the full requirement tree on every request. Inputs change only when a new registrar batch is imported (about once per term) or when requirements are edited (rarely).
- **Decision.**
  - `graduation_results(student_code, curriculum_id, batch_id, requirements_version, verdict, result, computed_at)` is filled by the import.
  - A read serves the stored row if its `batch_id` and `requirements_version` are current. Otherwise it recomputes and saves the row, so stale rows repair themselves.
  - Requirement edits increment the curriculum's version counter.
- **Alternatives considered**

| Option | For | Against | Verdict |
|---|---|---|---|
| Compute on every read (V4) | Always current; simple | Repeated work on the hot path | Baseline |
| **Precompute + version check** | One indexed read; correctness kept by version keys | Extra import time; more storage; invalidation logic to test | **Chosen** |
| Postgres materialized view | Declarative | The engine is TypeScript, not SQL; refresh is all-or-nothing | Rejected |
| Lambda memory cache only | No schema change | Each cold environment recomputes; no sharing between environments | Used only for the requirement tree (ADR-V6-5) |
| ElastiCache (Redis / Valkey) | Shared, fast cache | ≈ $12+ per month for the smallest node (as much as RDS); another VPC component; invalidation still needed | Rejected on cost |

- **Trade-offs.** The import takes longer, which matters less once the import is asynchronous (ADR-V6-6). The result JSON is stored per student, which is small at this scale.
- **Consequences.** A consistency script compares stored and recomputed results for every student (0 differences expected). The engine remains the single source of truth for the rules. This extends ADR-#69.

### ADR-V6-5 · Cache in the browser and in Lambda memory (no CDN)

- **Context.** CloudFront is not available in Learner Lab. Public curriculum data changes rarely, while personal data must never be cached by intermediaries.
- **Decision.**
  - Public GETs return `Cache-Control: public, max-age=300` with an `ETag`, and answer `If-None-Match` with 304. Protected routes return `no-store`.
  - On S3, HTML is `no-cache`, and CSS/JS URLs carry the build SHA so they can be `max-age=31536000, immutable`.
  - Each warm Lambda keeps the requirement trees and the course catalogue in module scope, with a 5-minute TTL and a version check.
- **Alternatives considered.**
  - *CloudFront:* not available.
  - *API Gateway caching:* REST API only, not HTTP API, and billed per hour.
  - *ElastiCache:* cost (see ADR-V6-4).
  - *No caching:* every page view repeats identical catalogue calls.
- **Trade-offs.** After a curriculum edit, other users may see old public data for up to 5 minutes. The editor's own view reloads straight away, because writes bypass the cache.
- **Consequences.** The 5-minute staleness window is documented on the program page's data note. Extends ADR-#78.

### ADR-V6-6 · Asynchronous registrar import through S3 events, with a dead-letter queue

- **Context.**
  - The synchronous import is limited by the HTTP API's 30-second integration timeout and Lambda's 6 MB request payload.
  - A failed request makes the user retry by hand, with no record of where it failed.
  - Registrar files are personal data and should not sit in long-lived storage.
- **Decision.**
  - `POST /registrar/imports` registers a `pending` batch and returns a presigned POST, valid for at most 5 minutes and limited by `content-length-range`, to a private imports bucket.
  - The S3 `ObjectCreated` event asynchronously invokes `import-worker`. It runs in the VPC and reads the object through a free S3 gateway endpoint.
  - The worker calls the same `importBatch()` used since V4.
  - After Lambda's asynchronous retries, failed events go to an SQS dead-letter queue, and a CloudWatch alarm on queue depth sends email.
  - Raw files expire after 30 days.
- **Alternatives considered**

| Option | For | Against | Verdict |
|---|---|---|---|
| Keep synchronous (V4) | Simple; immediate result | 30 s / 6 MB ceiling; no retry; no failure queue | Kept only if V6-02 shows realistic files fit comfortably |
| **S3 event → Lambda + DLQ** | No size or time ceiling below 15 minutes; built-in retries; file kept for redrive; no IAM role needed (resource policy) | Eventual status, so the UI must poll; more moving parts | **Chosen** (if V6-02 justifies it) |
| S3 → SQS → Lambda | Explicit queue with visibility timeout and batching | Another resource and permissions; little benefit at one file per term | Rejected |
| Step Functions workflow | Visual, with per-step retries | Needs an execution role, which we cannot create | Not possible |
| Registrar pushes over SFTP (Transfer Family) | Realistic production integration | ≈ $216 per month per endpoint; the registrar has no system to push from | Production path only |

- **Trade-offs.** The batch status becomes eventual (`pending → processing → applied/partial/failed`), so the UI polls. Idempotency matters more: S3 can deliver an event more than once, which is handled by the SHA-256 key the worker recomputes.
- **Consequences.** Batch status gains `pending` and `processing`. The private bucket holds personal data, so V7-07 reviews its lifecycle and encryption. Amends ADR-#68, which named this as the planned next step.

### ADR-V6-7 · Keep one API function; split out only the import worker

- **Context.** ADR-#71 chose one Lambda with an internal router, and planned to revisit it with measurements.
- **Decision.** The API stays in one function. The import worker becomes a separate function, because it has a different trigger (S3), a different timeout (minutes, not seconds), and possibly different memory.
- **Alternatives considered.**
  - *One function per route:* finer scaling and permissions, but in Learner Lab every function has the same `LabRole` anyway. It also means more cold-start environments and more connections, since each function's environments keep their own pool.
  - *Keep everything in one function:* the worker's long timeout would then apply to API requests too.
- **Trade-offs.** One API function means any route's deploy redeploys all routes. That is acceptable for a solo developer with CI.
- **Consequences.** There are two DB-connected functions, so connection budgeting (ADR-V6-8) adds the worker's maximum concurrency. Amends ADR-#71.

### ADR-V6-8 · Manage connections with pool size 1 and concurrency caps, not RDS Proxy

- **Context.** Each Lambda environment holds at most one connection. Under load, connections grow with concurrent environments, and a `db.t3.micro` or `db.t4g.micro` has a small `max_connections`.
- **Decision.**
  - Keep `pg` pool `max: 1`.
  - Limit the worker to a reserved concurrency of 1, so imports run one at a time; that is also correct for ordering.
  - Watch `DatabaseConnections` on the dashboard, and alarm before the limit.
- **Alternatives considered.**
  - *RDS Proxy:* pools connections and helps failover. But it costs about $22 a month (billed per vCPU of the instance, minimum 2), more than the database itself, and it needs a Secrets Manager secret read at runtime.
  - *A larger instance:* more connections, at more cost.
- **Trade-offs.** Concurrency, not RDS, becomes the throttle. API Gateway stage throttling returns 429 first, by design (as #105 showed).
- **Consequences.** Revisit if V6-08 shows connection saturation below the target rate.

## 9. Cost model

Approximate us-east-1 on-demand prices, ignoring the free tier.

**Variable cost per 1,000 API requests**

```
cost_per_1k = 1000 × ( API Gateway HTTP API  $1.00 / 1,000,000
                     + Lambda request         $0.20 / 1,000,000
                     + memory_GB × billed_seconds × price_per_GB_s )
price_per_GB_s = $0.0000166667 (x86_64) or $0.0000133334 (arm64)
```

| Illustrative configuration (to be replaced by measured values) | Lambda compute per 1k | API + requests per 1k | Total per 1k |
|---|---|---|---|
| 512 MB x86_64, 180 ms billed (compute on read) | $0.0015 | $0.0012 | **≈ $0.0027** |
| 1024 MB arm64, 60 ms billed (precomputed, bundled) | $0.0008 | $0.0012 | **≈ $0.0020** |

**Monthly view**

| Item | Class scale (≈ 200k requests/month) | 10× scale (≈ 2M requests/month) | Note |
|---|---|---|---|
| API Gateway + Lambda (variable) | ≈ $0.40–0.55 | ≈ $4.00–5.50 | From the table above |
| RDS micro, 24/7 | ≈ $12–13 | ≈ $12–13, or a larger class if CPU-bound | **Fixed and dominant.** Precompute is what keeps it on micro at 10× |
| RDS storage, 20 GB | ≈ $2.30 | ≈ $2.30 | |
| Imports bucket, SQS, gateway endpoint | < $0.05 | < $0.05 | Gateway endpoints are free; a few SQS requests per term cost almost nothing |
| CloudWatch alarms (≈ 8) and dashboard | ≈ $0.80 | ≈ $0.80 | The first 3 dashboards are free |
| Secrets Manager | $0.40 | $0.40 | From V5 |
| Load-testing credit (one-off) | ≈ $0.05 per run | — | 15k requests per 5-minute run at 50 requests/s, plus RDS hours |

**Takeaways for the cost discussion**

1. Request-driven cost is about 3 % of the bill at class scale. Latency work pays off in user experience and headroom, not directly in dollars.
2. The cost lever that matters is the database: stop it outside use (Learner Lab bills RDS even after **End Lab**), and keep it on the smallest class. Precompute and caching are what allow the smallest class to keep up at 10× load.
3. Options rejected on cost:
   - provisioned concurrency (≈ $5.40 per month per warm environment);
   - RDS Proxy (≈ $22 per month);
   - ElastiCache (≈ $12+ per month);
   - a NAT gateway (≈ $33 per month) or interface endpoints (≈ $7.30 per month per AZ) for runtime access to AWS services.

## 10. Learner Lab constraints relevant to V6

| Constraint | Effect |
|---|---|
| No IAM role creation | No Lambda Power Tuning (needs a Step Functions role), so the sweep is scripted. No Step Functions import workflow. S3 → Lambda and Lambda → SQS DLQ rely on resource policies and `LabRole` |
| No CloudFront | Caching is limited to the browser and Lambda memory (ADR-V6-5) |
| Lambda concurrency quota may be low in lab accounts | Load targets stay within it. API Gateway throttling is set below it, so excess load gets a clean 429 |
| Shared, noisy environment; sessions end after 4 h | Three runs per scenario, median reported, all runs inside one session |
| $50 credit shared across V4–V7 | Load tests are short (5 minutes per scenario); estimated credit is logged per run; RDS is stopped afterwards |
| No NAT gateway (cost) | The worker reads S3 through the free gateway endpoint. Alerts go through CloudWatch alarms, not direct SNS calls from inside the VPC |

## 11. Evidence collected for V6

- k6 scripts, the dataset generator and the protocol, in the repository.
- Baseline and after tables (section 7) with the raw k6 summaries and dashboard screenshots for each run.
- Charts: latency percentiles before and after; `Init Duration` distribution; import time against row count.
- The memory and architecture sweep table, with the chosen setting.
- The consistency check output for precomputed results (0 differences).
- The DLQ drill: a forced failure, the alarm email, a successful redrive.
- The cost table with measured durations substituted.

## 12. Risks and open questions

| Risk | Mitigation |
|---|---|
| Laptop network noise hides server-side gains | Report API Gateway `IntegrationLatency` and Lambda `Duration` next to the k6 latency |
| Precompute invalidation bug serves an outdated verdict | Version-keyed reads, the consistency script in CI, and an engine unit test for requirement edits |
| Asynchronous import complicates TC2 ("is the data in yet?") | The import page shows live batch status, and graduation pages show `dataStatus` from the last applied batch only |
| Concurrency quota too low for the 50 requests/s scenario | Cap scenarios at the quota, and state the quota in the results |

## 13. Related issues

V6-01 – V6-09 in `document/plan/issues-v4-v7.md`. ADR-V6-4 extends ADR-#69; ADR-V6-5 extends ADR-#78; ADR-V6-6 amends ADR-#68; ADR-V6-7 amends ADR-#71. See the ADR index in `document/v7/architecture-v7.md`.
