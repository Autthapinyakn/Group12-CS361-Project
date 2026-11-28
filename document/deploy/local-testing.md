# Local testing (no AWS credit)

The whole V4 system runs on a PC: PostgreSQL in Docker, and a small Node.js server that serves the frontend and passes `/api/*` requests to the real Lambda handler. Use it for development, for the role checklist, and as a fallback for user testing when Learner Lab is unavailable.

```
Browser http://localhost:3001 ──> backend/dev/server.ts ──┬─> frontend/ files
                                                          └─> /api/* → functions/api.handler ──> Postgres (Docker :5432)
```

## 1. Requirements

- Docker Desktop (running)
- Node.js 20 or 22 and npm
- Git Bash (Windows) or any POSIX shell

## 2. Start the database and load data

From the repository root:

```bash
docker compose up -d db
docker compose exec db sh /db/local/apply-all.sh
```

`apply-all.sh` creates the V3 schema on an empty database, then applies `seed_curricula.sql`, `migration_v4.sql`, `seed_v4_requirements.sql` and `seed_v4_faq.sql`. Connection for DBeaver: host `localhost`, port `5432`, database/user `cs361`, password `cs361-local-only`, SSL off.

Start from scratch at any time (deletes the local data):

```bash
docker compose down -v
```

## 3. Run the backend checks and the dev server

```bash
cd backend
npm ci
npm run typecheck
npm test
npm run dev
```

Open http://localhost:3001/index.html.

## 4. Sign in locally

On `localhost`, `login.html` shows a table of sample users instead of the Cognito button. Choosing one creates an **unsigned** token with that user's e-mail and groups. The dev server copies its claims into the request exactly as API Gateway's JWT authorizer would, so all role and scope checks in the Lambda run for real. The deployed API rejects such tokens, and the dev sign-in is disabled on any host other than localhost.

| Sample user | Role(s) | Use |
|---|---|---|
| `s6609650011@student.example.ac.th` | student | ELIGIBLE case |
| `s6609650012@student.example.ac.th` | student | NOT_ELIGIBLE (credits) |
| `s6609650016@student.example.ac.th` | student | INCOMPLETE_DATA (missing term) — TC1 |
| `s6609650017@student.example.ac.th` | student | outstanding debt |
| `new.student@student.example.ac.th` | student | no registrar record |
| `advisor.a@example.ac.th`, `advisor.b@example.ac.th` | instructor | advisee scope — TC2 |
| `staff@example.ac.th` | staff | registrar import, all students |
| `coordinator@example.ac.th` | coordinator, instructor | curriculum editor and history |

## 5. Load registrar data

Sign in as `staff@example.ac.th` → **นำเข้าข้อมูลทะเบียน** → upload `db/sample-registrar/registrar_2569-1.csv`, as of 1/2569. Then try `registrar_with_errors.csv` (partial) and `registrar_broken.csv` (failed). Uploading the same file twice shows the duplicate message.

Or from the command line (any staff token works locally):

```bash
TOKEN="$(printf '%s' '{"alg":"none"}' | base64 | tr -d '=').$(printf '%s' '{"sub":"dev","email":"staff@example.ac.th","email_verified":true,"token_use":"id","cognito:groups":["staff"]}' | base64 -w0 | tr -d '=' | tr '/+' '_-').dev"
python -c "import json,sys;print(json.dumps({'csv':open(sys.argv[1],encoding='utf-8').read(),'asOfYear':2569,'asOfSemester':1,'fileName':'registrar_2569-1.csv'}))" db/sample-registrar/registrar_2569-1.csv > /tmp/import.json
curl -s -X POST localhost:3001/api/registrar/imports -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" --data @/tmp/import.json
```

## 6. Failure tests you can run locally

| Test | How | Expected |
|---|---|---|
| Database down | `docker compose stop db`, reload `courses.html` | banner "แสดงข้อมูลที่บันทึกไว้ล่าสุด" with the cached data; `/api/health` → 503; private pages show a Thai error with "ลองใหม่" |
| Database back | `docker compose start db` | pages recover without restarting the server |
| Bad registrar file | upload `registrar_broken.csv` | failed batch; earlier data unchanged |
| Concurrent edit | edit the same entry in two tabs as coordinator | second save gets the 409 message |
| Direct DB edit | `UPDATE curriculum_courses …` in DBeaver | history shows the change with source "db" |
| Wrong role | sign in as a student, open `curriculum-edit.html` | "ไม่มีสิทธิ์เข้าถึงหน้านี้"; the API returns 403 too |

## 7. Why not LocalStack for V4

LocalStack was considered to avoid spending credit, but it does not help V4 much:

- The parts that need AWS-specific testing in V4 are **Cognito Hosted UI, the API Gateway JWT authorizer and RDS networking**. Cognito and RDS emulation are paid LocalStack features, and an emulated authorizer does not prove that the real one is configured correctly.
- The parts that can be tested locally (handler logic, SQL, role checks, the frontend) are covered better by the real handler + real PostgreSQL setup above, with no emulator to learn.
- Learning and debugging LocalStack would cost more time than the credit it saves in a solo, weekly-deadline project.

Where LocalStack becomes useful: **V6**, to test the asynchronous import (S3 `ObjectCreated` → Lambda → SQS dead-letter queue) without deploying, and **V5**, to dry-run SAM templates for S3/SQS/Lambda resources. Those services are in LocalStack's free tier.
