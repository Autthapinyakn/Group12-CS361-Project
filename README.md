# Group12-CS361-Project

**ระบบข้อมูลหลักสูตรและตรวจสอบการสำเร็จการศึกษา** (Curriculum Information & Graduation Verification System)
CS361 Cloud-based Software Architecting, มหาวิทยาลัยธรรมศาสตร์ · กลุ่ม 12

ระบบนี้ใช้งานได้ตามบทบาท:

| ผู้ใช้ | ทำอะไรได้ |
|---|---|
| ทุกคน | ค้นข้อมูลหลักสูตร แผนการเรียน รายวิชา วิชาบังคับก่อน และเงื่อนไขการจบ รวมถึงถามคำถามได้ |
| นักศึกษา | ตรวจว่าจบได้หรือยังจากข้อมูลสำนักทะเบียน |
| อาจารย์และเจ้าหน้าที่ | ตรวจนักศึกษาในความดูแล |
| เจ้าหน้าที่ | นำเข้าข้อมูลทะเบียน |
| ผู้ดูแลหลักสูตร | แก้แผนการเรียนโดยมีประวัติตรวจสอบได้ |
| ผู้ดูแลหลักสูตรและเจ้าหน้าที่ | ดูสถิติการใช้งาน |

เวอร์ชันปัจจุบัน: **V7 (Integrated System)** · ข้อกำหนดและสถานะทั้งหมดอยู่ใน [`document/context/context.md`](document/context/context.md)

## Architecture (V7)

```mermaid
flowchart LR
  U[Browser] -- HTTPS --> S3[S3 site<br/>REST endpoint + CSP]
  U -- Hosted UI + PKCE --> COG[Cognito<br/>student / instructor / staff / coordinator]
  U -- HTTPS + ID token --> API[API Gateway HTTP API<br/>JWT authorizer, throttling]
  API --> L[Lambda api<br/>router + role/scope checks + cache]
  EB[EventBridge rule] --> D[Lambda db-admin<br/>migrations, purge]
  subgraph VPC
    L -- TLS as app_api --> RDS[(RDS PostgreSQL<br/>private)]
    D -- TLS --> RDS
  end
  L -.-> CW[CloudWatch alarms] --> SNS[SNS email]
```

| เอกสาร | ที่อยู่ |
|---|---|
| Diagram, trust boundaries, ADR index, Well-Architected review | [`document/v7/architecture-v7.md`](document/v7/architecture-v7.md) |
| V4 | [`document/v4/architecture-v4.md`](document/v4/architecture-v4.md) |
| V5 automation | [`document/v5/architecture-v5.md`](document/v5/architecture-v5.md) |
| V6 performance & cost | [`document/v6/architecture-v6.md`](document/v6/architecture-v6.md) |

## โครงสร้าง repository

| Path | เนื้อหา |
|---|---|
| `frontend/` | HTML, CSS และ ES modules (UI ภาษาไทย) script ของแต่ละหน้าอยู่ใน `frontend/pages/` |
| `backend/` | Lambda TypeScript ประกอบด้วย:<br/>- `src/functions/api.ts` (router 20 route)<br/>- `src/functions/dbAdmin.ts` (migration, maintenance)<br/>- `src/domain/` (graduation engine, CSV parser)<br/>- `test/` และ `dev/server.ts` (dev server บนเครื่อง) |
| `db/migrations/` | SQL migration มีเลขลำดับ (0001–0007) |
| `db/sample-registrar/` | ข้อมูลทะเบียนสังเคราะห์ และ generator (`--students N` สำหรับ load test) |
| `infra/` | AWS SAM templates: `data.yaml` (RDS, secrets) และ `app.yaml` (S3, Cognito, Lambda, HTTP API, alarms) |
| `scripts/` | deploy, teardown, seed users, e2e, import, perf, cold start, failure test, restore drill |
| `perf/` | k6 scenario และ Logs Insights query (V6) |
| `evidence/` | log และผลรันจริงที่อ้างใน Evidence Index |
| `.github/workflows/ci.yml` | CI ทุก PR |
| `document/` | เอกสารทั้งหมด (ภาษาไทย) |

## รันบนเครื่อง (ไม่ใช้เครดิต AWS)

```bash
docker compose up -d db
cd backend
npm ci
npm run db:migrate
npx tsx scripts/db-admin.ts seed-sample
npm test
npm run dev
```

เปิด http://localhost:3001/index.html แล้วเลือกผู้ใช้ตัวอย่างในหน้า `login.html` รายละเอียดอยู่ใน [`document/deploy/local-testing.md`](document/deploy/local-testing.md)

## Deploy บน AWS Academy Learner Lab (จาก CloudShell)

```bash
git clone https://github.com/Autthapinyakn/Group12-CS361-Project.git && cd Group12-CS361-Project
scripts/deploy.sh --alert-email <อีเมล> --seed-sample     # สร้างหรืออัปเดตทั้งระบบ + migrate + smoke test
cp scripts/users.example.csv scripts/users.local.csv     # ตั้งรหัสผ่านทดสอบ (ไฟล์นี้ไม่ถูก commit)
scripts/seed-users.sh
scripts/e2e-roles.sh                                      # access matrix 5 บทบาท
```

| งาน | คำสั่ง |
|---|---|
| สร้างระบบใหม่ทั้งหมด (rebuild rehearsal) | `scripts/teardown.sh` แล้ว `scripts/deploy.sh --seed-sample` |
| วัดผล V6 | ดู [`perf/README.md`](perf/README.md) |
| Failure test | `scripts/failure-rds-stop.sh` |
| Restore drill | `scripts/restore-drill.sh` |
| ตรวจสิทธิ์ DB | `scripts/db-admin.sh verify-app-role` |

คู่มือเต็ม: [`document/deploy/deploy-learner-lab.md`](document/deploy/deploy-learner-lab.md)

## API

| Method และ path | สิทธิ์ | หน้าที่ |
|---|---|---|
| `GET /health` | สาธารณะ | สถานะ API และฐานข้อมูล |
| `GET /courses`, `GET /courses/{id}`, `GET /curricula` | สาธารณะ | คลังรายวิชา |
| `GET /curriculum/{curriculumId}` (`/electives`, `/requirements`) | สาธารณะ | แผนการเรียน กลุ่มวิชาเลือก เงื่อนไขการจบ |
| `GET /qa/search?q=`, `POST /qa/questions` | สาธารณะ | Q&A |
| `GET /me` | login แล้ว | ตัวตนและบทบาท |
| `GET /graduation/me` | student | ตรวจการจบของตนเอง |
| `GET /graduation/students`, `GET /graduation/students/{studentCode}` | instructor (advisee), staff (ทุกคน) | ตรวจนักศึกษา |
| `POST`, `GET /registrar/imports` | staff | นำเข้าข้อมูลทะเบียนและประวัติ |
| `POST`, `PUT`, `DELETE /curriculum/{curriculumId}/entries` | coordinator | แก้แผนการเรียน (optimistic locking) |
| `GET /audit/curriculum-changes` | coordinator, staff | ประวัติการแก้ไข |
| `GET /stats/summary` | coordinator, staff | สถิติการใช้งาน (FR9) |

## เวอร์ชัน

| เวอร์ชัน | ขอบเขต |
|---|---|
| V1 | ปัญหา ผู้ใช้ ขอบเขตระบบ หน้า static |
| V2 | ฐานข้อมูลหลักสูตรและ API อ่านข้อมูล |
| V3 | login ด้วย Cognito หน้าแยกตามบทบาท แก้ไขหลักสูตร |
| V4 | ตรวจการจบจากข้อมูลทะเบียน, CSV exchange, ความพร้อมใช้งานเมื่อข้อมูลไม่ครบ, audit trail, Q&A |
| V5 | IaC (SAM), RDS private, migration อัตโนมัติ, deploy ด้วย script, CI |
| V6 | วัด critical path แล้วปรับปรุงด้วย esbuild, cache, memory พร้อม cost model |
| V7 | สถิติการใช้งาน (FR9), DB role แบบ least privilege, CSP, failure test, restore drill, Well-Architected review |

## หลักฐานและการใช้ AI

- รายการหลักฐานทั้งหมด: [`document/final/evidence-index.md`](document/final/evidence-index.md) ทุกรายการมาจากการรันจริง
- **การใช้ AI:** ใช้ Claude Code ช่วยออกแบบ เขียนโค้ด test และเอกสาร
- **การตรวจสอบ:** ผู้พัฒนาตรวจทุกการเปลี่ยนแปลงด้วย test, CI และการรันจริงบน AWS
- **การรันวัดผล:** ผู้พัฒนาเป็นผู้รันการวัดผลและ deploy ทั้งหมดเอง
