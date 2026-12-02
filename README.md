# Group12-CS361-Project

ระบบข้อมูลหลักสูตรและตรวจสอบการสำเร็จการศึกษา (Curriculum Information & Graduation Verification System) ของกลุ่ม 12 วิชา CS361 Cloud-based Software Architecting มหาวิทยาลัยธรรมศาสตร์

**ผู้ใช้แต่ละบทบาททำอะไรได้บ้าง**
- **บุคคลทั่วไป:** ดูและค้นหาหลักสูตร แผนการเรียน รายวิชา วิชาบังคับก่อน เงื่อนไขการจบ และถามคำถามได้โดยไม่ต้อง login
- **นักศึกษา:** ตรวจสถานะการจบของตนเองจากข้อมูลสำนักทะเบียน
- **อาจารย์:** ตรวจสถานะการจบของนักศึกษาในที่ปรึกษา
- **เจ้าหน้าที่:** ตรวจนักศึกษาทุกคน นำเข้าข้อมูลทะเบียน (CSV) และดูสถิติการใช้งาน
- **ผู้ดูแลหลักสูตร:** แก้แผนการเรียน ดูประวัติการแก้ไข และดูสถิติการใช้งาน

เวอร์ชันปัจจุบัน: **V7** (integrated system) deploy ด้วย IaC บน AWS Academy Learner Lab

| | |
|---|---|
| ระบบที่ deploy แล้ว | https://g12-app-sitebucket-vxkmhosy8tjw.s3.us-east-1.amazonaws.com/index.html |
| Evidence Index | [`document/final/evidence-index.md`](document/final/evidence-index.md) |
| บัญชีทดสอบ | ดูรายงานข้อ 3.4 (บัญชีสังเคราะห์ทั้งหมด ไม่มีข้อมูลส่วนบุคคลจริง) |

> ระบบรันอยู่ใน Learner Lab ถ้า lab session ถูก End, Lambda จะเชื่อมฐานข้อมูลไม่ได้ ต้อง Start Lab ก่อนใช้งาน

## สถาปัตยกรรม (V7)

```mermaid
flowchart LR
  U[Browser] -- HTTPS --> S3[S3 static site<br/>HTML/JS + CSP]
  U -- Hosted UI + PKCE --> COG[Cognito<br/>4 groups]
  U -- HTTPS + ID token --> API[API Gateway HTTP API<br/>JWT authorizer, throttling]
  API --> L[Lambda api<br/>router, role checks, cache]
  subgraph VPC["Default VPC (private)"]
    L -- TLS as app_api --> RDS[(RDS PostgreSQL 16<br/>private, encrypted)]
    D[Lambda db-admin<br/>migrate, purge, verify] -- TLS as master --> RDS
  end
  EB[EventBridge weekly] --> D
  SM[Secrets Manager] -. resolved at deploy .-> L & D
  L -.-> CW[CloudWatch logs + alarms] --> SNS[SNS email]
```

- **IaC เป็น AWS SAM 2 stack:**
  - `g12-data` (`infra/data.yaml`): security group, DB subnet group, secret, RDS
  - `g12-app` (`infra/app.yaml`): S3, Cognito, Lambda ×2, HTTP API, alarm, SNS, EventBridge
- **ทุก Lambda ใช้ `LabRole`** เพราะ Learner Lab ไม่อนุญาตให้สร้าง IAM role
  - least privilege ทำที่ระดับฐานข้อมูลแทน: `api` ต่อด้วย role `app_api` ที่แก้ schema และ audit log ไม่ได้
- **RDS ไม่มี public IP:** schema สร้างผ่าน Lambda `db-admin` ด้วย migration `db/migrations/0001–0007` ที่มี checksum และ advisory lock

## โครงสร้าง repo

| Path | เนื้อหา |
|---|---|
| `frontend/` | เว็บ static (HTML, CSS, ES modules) `config.js` ถูกสร้างจาก stack output ตอน deploy |
| `backend/` | Lambda (TypeScript): `src/functions/api.ts` (router), `src/functions/dbAdmin.ts`, `src/domain/` (engine ตรวจการจบ, CSV parser), `src/providers/` (SQL), `test/`, `dev/server.ts` (server สำหรับรันบนเครื่อง) |
| `db/migrations/` | schema และข้อมูลตั้งต้น 0001–0007 |
| `db/sample-registrar/` | ไฟล์ทะเบียนสังเคราะห์ และ `generate_samples.py` |
| `infra/` | SAM templates (`data.yaml`, `app.yaml`) |
| `scripts/` | deploy, teardown, สร้างผู้ใช้ทดสอบ, e2e, วัดผล, failure test, restore drill, redact หลักฐาน |
| `perf/` | k6 scripts และ Logs Insights queries สำหรับ V6 (`perf/README.md`) |
| `evidence/` | log และผลจริงจากการรันบน AWS (redact แล้ว) |
| `.github/workflows/ci.yml` | CI |
| `docker-compose.yml` | PostgreSQL สำหรับรันบนเครื่อง |

## 1. รันบนเครื่อง (ไม่ใช้เครดิต AWS)

**ต้องมี:** Docker Desktop, Node.js 20 หรือ 22 และ Git Bash (Windows) หรือ shell แบบ POSIX

```bash
docker compose up -d db                        # PostgreSQL 16 ที่ localhost:5432
cd backend
npm ci
npm run db:migrate                             # รัน db/migrations ตามลำดับ (โค้ดเดียวกับ db-admin บน AWS)
npx tsx scripts/db-admin.ts seed-sample        # import ข้อมูลทะเบียนตัวอย่าง
npm run typecheck && npm test
npm run dev                                    # http://localhost:3001/index.html
```

- **Login บนเครื่อง:** หน้า `login.html` บน localhost จะแสดงรายชื่อผู้ใช้ตัวอย่างแทนปุ่ม Cognito
  - token ที่ได้ไม่มีลายเซ็น ใช้ได้เฉพาะ dev server เท่านั้น API บน AWS ปฏิเสธ token แบบนี้
  - dev server ใส่ claim ให้ request เหมือน JWT authorizer การตรวจสิทธิ์ใน Lambda จึงทำงานจริงทุกขั้น
- **ลองนำเข้าข้อมูลทะเบียน:** login เป็น `staff@example.ac.th` → นำเข้าข้อมูลทะเบียน → upload ไฟล์ใน `db/sample-registrar/`
  - `registrar_with_errors.csv` จะได้ผล partial
  - `registrar_broken.csv` จะได้ผล failed
  - upload ไฟล์เดิมซ้ำจะได้ 409
- **ลบข้อมูลบนเครื่องทั้งหมด:** `docker compose down -v`

## 2. Deploy บน AWS Academy Learner Lab

ทุกคำสั่งรันใน **AWS CloudShell** region **us-east-1** CloudShell มี AWS CLI, SAM CLI, Node.js, git และ jq ติดตั้งไว้แล้ว

**ข้อจำกัดของ Learner Lab**
- ใช้ได้เฉพาะ `LabRole`
- session มีอายุ 4 ชั่วโมง ควรเริ่ม deploy เมื่อเหลือเวลาอย่างน้อย 45 นาที เพราะสร้าง RDS ใช้เวลาประมาณ 15 นาที
- ถ้า session หมดกลางทาง ให้รัน `deploy.sh` ซ้ำใน session ใหม่

```bash
git clone https://github.com/Autthapinyakn/Group12-CS361-Project.git
cd Group12-CS361-Project
scripts/deploy.sh --alert-email <อีเมลรับ alarm> --seed-sample
```

`deploy.sh` ทำตามลำดับและบันทึกเวลาแต่ละขั้นลง `evidence/v5/deploy-<เวลา>.log`:
1. preflight
2. `npm ci`, unit test และ build package (esbuild)
3. deploy stack `g12-data` แล้ว `g12-app`
4. เรียก `db-admin migrate` (และ import ข้อมูลตัวอย่างเมื่อใส่ `--seed-sample`)
5. สร้าง `config.js` จาก stack output แล้ว upload เว็บ
6. smoke test ได้แก่ `/health`, `/curricula`, 401 เมื่อไม่มี token, หน้าเว็บ และ `config.js`

ผลที่ต้องเห็นคือบรรทัด `DEPLOY OK` พร้อม URL ของเว็บและ API รันซ้ำได้ stack ที่ไม่มีการเปลี่ยนแปลงจะถูกข้าม

**ขั้นที่ยังต้องทำมือ**
1. กดยืนยันอีเมล SNS ("Subscription Confirmation") หลัง deploy ครั้งแรก
2. สร้างผู้ใช้ทดสอบ:

   ```bash
   cp scripts/users.example.csv scripts/users.local.csv   # ใส่รหัสผ่าน (≥10 ตัว มีตัวพิมพ์ใหญ่ ตัวพิมพ์เล็ก และตัวเลข)
   scripts/seed-users.sh                                 # users.local.csv อยู่ใน .gitignore ห้าม commit
   ```

**ตัวเลือกอื่นของ `deploy.sh`**

| ตัวเลือก | ใช้ทำอะไร |
|---|---|
| `--memory MB` | memory ของ Lambda api (ค่าเริ่มต้น 512) |
| `--build tsc\|esbuild` | รูปแบบ package (ค่าเริ่มต้นคือ esbuild; tsc คือ baseline ของ V6) |
| `--cache-ttl SECONDS` | cache ข้อมูลอ้างอิงใน Lambda และ `Cache-Control` (0 = ปิด, ค่าเริ่มต้น 300) |
| `--nonce VALUE` | บังคับสร้าง execution environment ใหม่ (ใช้วัด cold start) |
| `--snapshot ID` | สร้างฐานข้อมูลจาก RDS snapshot (ใช้ใน restore drill) |

## 3. ตรวจระบบหลัง deploy

```bash
scripts/e2e-roles.sh                     # access matrix 14 route × 6 identity (guest, 4 บทบาท, token ปลอม) ต้องจบด้วย E2E ROLES OK
scripts/db-admin.sh status               # migration history, historyOk, rds.force_ssl
scripts/db-admin.sh verify-app-role      # app_api อ่าน/เขียนได้ แต่ CREATE/DROP/ALTER, แก้ audit log, แก้ migration history ไม่ได้
```

ผลถูกบันทึกใน `evidence/v7/`

## 4. Teardown และ rebuild

```bash
scripts/teardown.sh                      # ลบ g12-app แล้ว g12-data (RDS เก็บ final snapshot ไว้ เพราะตั้ง DeletionPolicy: Snapshot)
scripts/deploy.sh --alert-email <อีเมล> --seed-sample
scripts/seed-users.sh
scripts/e2e-roles.sh
```

- การลบ `g12-data` ต้องรอ AWS ปล่อย network interface ของ Lambda ใช้เวลาได้ 20–40 นาที
- ใช้ `scripts/teardown.sh --keep-data` ถ้าต้องการลบเฉพาะ app stack และเก็บฐานข้อมูลไว้

## 5. วัด performance และ cost (V6)

ขั้นตอนเต็มอยู่ใน [`perf/README.md`](perf/README.md) ย่อได้ดังนี้

```bash
python3 db/sample-registrar/generate_samples.py --students 1000 --out perf/data
scripts/import-csv.sh --k6-codes perf/data/load-students-*.csv
scripts/deploy.sh --build tsc --cache-ttl 0 --skip-tests && scripts/perf-run.sh baseline
scripts/deploy.sh --build esbuild --skip-tests           && scripts/perf-run.sh esbuild
scripts/cold-start.sh baseline 20
```

- เปลี่ยนค่าตั้งทีละอย่าง บน environment และ dataset เดียวกัน
- ผลแต่ละรอบเก็บใน `evidence/v6/<ขั้น>/` พร้อม git SHA และค่าตั้งของรอบนั้น

## 6. Failure test และ restore drill (V7)

```bash
scripts/failure-rds-stop.sh     # หยุด RDS → /health 503 → alarm → เปิด RDS → กลับมา 200 (~20–30 นาที)
scripts/restore-drill.sh        # marker → snapshot → marker → restore → วัด RTO/RPO (~30–45 นาที)
```

- **ระหว่าง `failure-rds-stop.sh`:** เปิด `courses.html` ในเบราว์เซอร์ หน้านี้ต้องแสดงข้อมูลที่บันทึกไว้ล่าสุดพร้อมแถบเตือน
- **หลัง `restore-drill.sh`:** `deploy.sh` จะใช้ snapshot เดิมต่อไปโดยอัตโนมัติ ห้ามล้างค่านี้ ไม่เช่นนั้น CloudFormation จะสร้างฐานข้อมูลว่างใหม่

## 7. CI

GitHub Actions (`.github/workflows/ci.yml`) รันทุก pull request:
- **backend:** `npm ci` → typecheck → unit test → migration บน PostgreSQL 16 ว่าง → build Lambda package
- **templates:** `cfn-lint` ตรวจ `infra/data.yaml` และ `infra/app.yaml`

ไม่มีขั้น deploy ใน CI (CD) เพราะ credentials ของ Learner Lab หมดอายุทุก 4 ชั่วโมงและเก็บใน GitHub ไม่ได้

## 8. ควบคุมค่าใช้จ่ายและหลักฐาน

- **หยุด RDS เมื่อไม่ใช้งาน** RDS คิดเงินต่อแม้กด End Lab ส่วน Lambda, API และ S3 ไม่มีค่าใช้จ่ายถ้าไม่มี request

  ```bash
  DB=$(aws cloudformation describe-stacks --stack-name g12-data --query "Stacks[0].Outputs[?OutputKey=='DbInstanceId'].OutputValue" --output text)
  aws rds stop-db-instance  --db-instance-identifier "$DB"
  aws rds start-db-instance --db-instance-identifier "$DB"    # ใช้เวลาประมาณ 5 นาที
  ```

- **ก่อน commit `evidence/`** ให้รัน `scripts/redact-evidence.sh` แล้ว `scripts/redact-evidence.sh --apply`
  - script จะแทน Account ID, อีเมลจริง, ชื่อ session ของ STS และ User Pool ID ด้วย placeholder
  - ต้นฉบับถูกเก็บไว้ใน `evidence-originals-*.tar.gz` ซึ่งอยู่ใน `.gitignore`
  - screenshot ต้องเบลอเอง

## API

| Method และ path | สิทธิ์ | หน้าที่ |
|---|---|---|
| `GET /health` | สาธารณะ | สถานะ API และฐานข้อมูล |
| `GET /courses`, `GET /courses/{id}`, `GET /curricula` | สาธารณะ | รายวิชาและหลักสูตร |
| `GET /curriculum/{curriculumId}` (`/electives`, `/requirements`) | สาธารณะ | แผนการเรียน กลุ่มวิชาเลือก เงื่อนไขการจบ |
| `GET /qa/search?q=`, `POST /qa/questions` | สาธารณะ | ค้นคำถามและส่งคำถาม |
| `GET /me` | login แล้ว | ตัวตนและบทบาท |
| `GET /graduation/me` | student | ตรวจการจบของตนเอง |
| `GET /graduation/students`, `GET /graduation/students/{studentCode}` | instructor (เฉพาะนักศึกษาในที่ปรึกษา), staff (ทุกคน) | ตรวจการจบของนักศึกษา |
| `POST /registrar/imports`, `GET /registrar/imports` | staff | นำเข้า CSV ทะเบียนและประวัติการนำเข้า |
| `POST`, `PUT`, `DELETE /curriculum/{curriculumId}/entries` | coordinator | แก้แผนการเรียน (optimistic locking ตอบ 409 เมื่อแก้ชนกัน) |
| `GET /audit/curriculum-changes` | coordinator, staff | ประวัติการแก้หลักสูตร |
| `GET /stats/summary` | coordinator, staff | สถิติการใช้งานแบบไม่ระบุตัวตน (FR9) |

`{curriculumId}` รับได้ทั้ง UUID และรหัสหลักสูตร (`applied-cs`, `cis-cs`, `cnc`)

## เวอร์ชัน

| เวอร์ชัน | ขอบเขต |
|---|---|
| V1 | ปัญหา ผู้ใช้ ขอบเขตระบบ และหน้าเว็บ static |
| V2 | ฐานข้อมูลหลักสูตรและ API อ่านข้อมูลสาธารณะ |
| V3 | Login ด้วย Cognito, หน้าตามบทบาท, ต้นแบบการแก้หลักสูตร |
| V4 | ตรวจการจบจากข้อมูลทะเบียน, นำเข้า CSV, รองรับข้อมูลขาด, audit log, Q&A (สร้างด้วยมือ) |
| V5 | IaC (SAM 2 stack), RDS private, migration ผ่าน Lambda, deploy/teardown script, CI |
| V6 | วัด performance และ cost: esbuild, cache ใน Lambda, เลือก memory จากผลวัด |
| V7 | สถิติการใช้งาน (FR9), DB role `app_api`, CSP, failure test, restore drill, Well-Architected review |
