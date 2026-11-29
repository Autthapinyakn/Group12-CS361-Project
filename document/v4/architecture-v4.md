# Architecture V4 — ตรวจการจบ, ข้อมูลภายนอก, Scale & Availability

กลุ่ม 12 · CS361 · ระบบข้อมูลหลักสูตรและตรวจสอบการสำเร็จการศึกษา

| | |
|---|---|
| ข้อกำหนดของเวอร์ชัน | ตรวจสถานะการจบจากข้อมูลสำนักทะเบียน; ออกแบบการแลกเปลี่ยนข้อมูลกับระบบภายนอก; ระบบต้องทำงานต่อได้เมื่อข้อมูลหรือช่องทางภายนอกยังไม่พร้อม (TC1 นักศึกษา, TC2 อาจารย์/เจ้าหน้าที่); ทดสอบกับผู้ใช้จริงอย่างน้อย 3 คนใน 2 บทบาทขึ้นไป |
| Theme | Scale & Availability |
| กำหนดส่ง | จ. 2 พ.ย. 2569 |
| สถานะ | **Implemented** (โค้ดใน `backend/`, `db/`, `frontend/`); การ deploy ตาม `document/deploy/deploy-learner-lab.md` |
| Issues | #67 – #109 ใน `document/plan/issues-v4-v7.md` |
| เอกสารที่เกี่ยวข้อง | ER diagram `document/er/er-diagram-v1-v7.mmd`, CSV contract `document/v4/registrar-csv-contract.md`, code review `document/v4/code-review-v4.md` |

> **หมายเหตุ (V5):** ไฟล์ SQL เดิมใน `db/*.sql` ที่อ้างในเอกสารนี้ (เช่น `db/migration_v4.sql`) ถูกย้ายไปเป็น migration มีเลขลำดับ `db/migrations/0001–0005` และรันด้วย runner (`backend/src/lib/migrate.ts`) ตั้งแต่ V5 เนื้อหาเดิมไม่เปลี่ยน ยกเว้นตัด `BEGIN`/`COMMIT` ออกให้ runner คุม transaction

## 1. สรุป

V4 เปลี่ยน prototype ของ V3 (แคตตาล็อกสาธารณะแบบอ่านอย่างเดียว และหน้าตรวจการจบแบบ mock) ให้เป็นระบบที่ทำงานได้จริง:

- **ตรวจการจบจากข้อมูลสำนักทะเบียน (FR4, FR5).** เจ้าหน้าที่นำเข้าไฟล์ CSV ที่ export จากสำนักทะเบียน audit engine แบบ pure function ตรวจทุกกฎของหลักสูตร 2566 (มคอ.2): 123 หน่วยกิต, GPAX ≥ 2.00, ไม่เกิน 16 ภาคการศึกษาปกติ, ไม่มีหนี้ค้าง, สถานภาพปกติ, ครบทุกหมวดวิชา, กฎเกรดขั้นต่ำและค่าเฉลี่ยขั้นต่ำ ผลมี 3 สถานะ: `ELIGIBLE`, `NOT_ELIGIBLE`, `INCOMPLETE_DATA`
- **แลกเปลี่ยนข้อมูลกับระบบภายนอก (FR6).** CSV แบบ batch, idempotent ด้วย SHA-256, ตรวจความถูกต้องรายนักศึกษา, บันทึกผลราย batch (`applied` / `partial` / `failed`) ไฟล์เสียจะไม่ทับข้อมูลดีที่มีอยู่
- **ความพร้อมใช้งานเมื่อภายนอกยังไม่พร้อม (TC1, TC2).** การตรวจอ่านจาก snapshot ล่าสุดที่ดีเสมอ บอกชัดว่าข้อมูลเก่าแค่ไหนและขาดภาคใด และจะตอบว่า "ข้อมูลไม่ครบ" เฉพาะเมื่อข้อมูลที่ขาดอาจเปลี่ยนคำตอบได้ หน้าสาธารณะใช้สำเนาล่าสุดในเบราว์เซอร์เมื่อ API ล่ม
- **ควบคุมสิทธิ์จริง (FR3–FR8).** Cognito group `student`, `instructor`, `staff`, `coordinator`; JWT authorizer ของ API Gateway ตรวจ token; Lambda ตรวจบทบาทและขอบเขตข้อมูลทุก request
- **แก้หลักสูตรพร้อม audit trail (FR7, FR8).** Optimistic locking ตอบ HTTP 409 เมื่อแก้พร้อมกัน; trigger ของ Postgres เขียน log แบบ append-only ทุกการเปลี่ยนแปลง รวมถึงการแก้ตรงในฐานข้อมูล
- **Q&A โดยไม่ใช้ LLM (FR2).** FAQ ที่ curate ไว้ จับคู่ด้วย keyword แสดงวิชาที่เกี่ยวข้อง และมีฟอร์มส่งคำถามที่ยังไม่มีคำตอบ

## 2. บริบทและข้อจำกัด

| ข้อจำกัด | ผลต่อการออกแบบ |
|---|---|
| AWS Academy Learner Lab: มีแค่ `LabRole` สร้าง IAM role ไม่ได้ | ทุก Lambda ใช้ `LabRole`; ไม่ใช้ CDK (bootstrap สร้าง role); ไม่มี SMS/MFA ของ Cognito (ต้องใช้ role) |
| ไม่มี CloudFront ใน Learner Lab | Frontend เสิร์ฟจาก **S3 REST endpoint ผ่าน HTTPS** (ADR-1) |
| ไม่มี Multi-AZ RDS | Single-AZ พร้อม automated backup และ PITR บวก `pg_dump` รายสัปดาห์ (ADR-7) |
| เครดิต $50; RDS ยังคิดเงินหลัง "End Lab"; เครดิตหมดแล้วบัญชีถูกล้าง | ใช้ RDS class เล็กที่สุด, หยุด RDS เมื่อไม่ใช้, ตารางค่าใช้จ่ายใน §9 |
| session ละ 4 ชั่วโมง credential หมุนเวียน | V4 ไม่มี CI deploy; deploy ด้วยมือตามคู่มือ และทำอัตโนมัติใน V5 |
| สำนักทะเบียนไม่มี API; ข้อมูลเปลี่ยนภาคละครั้ง; เป็นข้อมูลส่วนบุคคล | แลกเปลี่ยนแบบไฟล์ batch ไม่เรียกแบบ live (ADR-2) |
| พัฒนาคนเดียว กำหนดส่งทุกสัปดาห์ | Lambda เดียวพร้อม router ภายใน (ADR-5); environment บนเครื่องด้วย Docker เพื่อไม่ใช้เครดิต |

## 3. การโยงข้อกำหนด (traceability)

| ข้อกำหนด | หน้า | API | ตาราง | Test |
|---|---|---|---|---|
| FR1 หลักสูตร แผนการเรียน รายวิชา วิชาบังคับก่อน เงื่อนไขการจบ (สาธารณะ) | `courses.html`, `program.html`, `about-cs.html` | `GET /courses`, `/curricula`, `/curriculum/{id}`, `/electives`, `/requirements` | ตารางหลักสูตร, `grad_requirement_*` | manual, role matrix |
| FR2 Q&A | `qa.html` | `GET /qa/search`, `POST /qa/questions` | `faq_entries`, `questions` | manual |
| FR3 login ตามบทบาท | `login.html`, `layout.js` | JWT authorizer, `GET /me` | `users` | `auth.test.ts` |
| FR4 นักศึกษาตรวจสถานะตนเอง (TC1) | `graduation-requirements.html` | `GET /graduation/me` | `students`, `student_course_records` | `graduationAudit.test.ts` (นักศึกษา 9 คน + กรณีหลักสูตรที่ยังไม่ตั้งค่า) |
| FR5 อาจารย์/เจ้าหน้าที่ตรวจนักศึกษา (TC2) | `graduation-status.html` | `GET /graduation/students`, `/graduation/students/{code}` | เหมือนข้างบน | role matrix, 403 สำหรับคนที่ไม่ใช่ advisee |
| FR6 แลกเปลี่ยนข้อมูลทะเบียน | `registrar-import.html` | `POST/GET /registrar/imports` | `registrar_import_batches` | `registrarCsv.test.ts`, failure tests |
| FR7 แก้หลักสูตร | `curriculum-edit.html` | `POST/PUT/DELETE /curriculum/{id}/entries` | `curriculum_courses`, `courses` | test 409 |
| FR8 ประวัติการแก้ไข | `curriculum-edit.html` | `GET /audit/curriculum-changes` | `curriculum_edit_log` | test trigger (แก้ผ่าน API และ DB) |
| FR9 สถิติการใช้งาน | — | — | — | **V7** |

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

| Component | หน้าที่ | AWS service / ไฟล์ | หมายเหตุ |
|---|---|---|---|
| Static site | หน้าเว็บและ logic ฝั่ง client | S3 bucket, REST endpoint HTTPS; `frontend/` | `config.js` เก็บ URL ของ API และ ID ของ Cognito; ไม่มีขั้น build |
| Shared client modules | Layout, API client (timeout, retry, cache สำเนาล่าสุด), auth (PKCE), ตัวแสดงผลการตรวจ | `layout.js`, `api.js`, `auth.js`, `gradAudit.js`, `ui.js` | ใส่ข้อมูลจาก API ด้วย `textContent` เท่านั้น (ไม่ใช้ `innerHTML`) |
| Identity | Login, group | Cognito user pool, Hosted UI, public app client | ID token มี `email`, `email_verified`, `cognito:groups` |
| API | Routing, ตรวจ token, throttling, CORS | API Gateway HTTP API, JWT authorizer | route สาธารณะไม่มี authorizer; route ส่วนตัวต้องมี ID token ที่ถูกต้อง |
| Lambda `api` | handler เดียวพร้อม router ภายใน | `backend/src/functions/api.ts` | ตรวจบทบาทใน `lib/auth.ts`; log แบบมีโครงสร้าง 1 บรรทัดต่อ request |
| Audit engine | กฎการจบเป็น pure function | `backend/src/domain/graduationAudit.ts` | ไม่มี I/O; unit test ด้วยนักศึกษาสังเคราะห์ 9 คน |
| CSV parser | ตรวจตาม registrar contract | `backend/src/domain/registrarCsv.ts` | ปฏิเสธนักศึกษาทั้งคนถ้ามีแถวใดของคนนั้นไม่ถูกต้อง |
| Database | แหล่งข้อมูลหลัก, audit trail | RDS PostgreSQL; `db/migration_v4.sql` (V5: `db/migrations/0002_migration_v4.sql`) | trigger สำหรับ audit log และกันการแก้ log |
| Monitoring | ตรวจจับปัญหา | CloudWatch alarms → SNS email | `/health` ตรวจการเชื่อมต่อ DB |

## 6. Data flow หลัก

### 6.1 นักศึกษาตรวจสถานะการจบ (FR4, TC1)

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

### 6.2 นำเข้าข้อมูลทะเบียน (FR6)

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

### 6.3 แก้หลักสูตรและ audit (FR7, FR8)

1. ผู้ดูแลหลักสูตรแก้รายการ หน้าเว็บส่ง `version` ที่โหลดมาไปด้วย
2. Lambda เปิด transaction แล้วเรียก `set_config('app.actor_email', …, true)` และ `app.actor_role`
3. `UPDATE … WHERE version = $loaded` ถ้าไม่มีแถวถูกแก้ แปลว่ามีคนบันทึกก่อน → **409 `version_conflict`** หน้าเว็บเสนอให้ "โหลดข้อมูลล่าสุด"
4. trigger `audit_curriculum_change()` เขียนแถวเก่าและใหม่ ผู้แก้ และ `source = 'api'` การแก้ใน DBeaver ไม่มีค่า actor จึงถูกบันทึกเป็น `source = 'db'`
5. `forbid_audit_mutation()` ปฏิเสธ `UPDATE`, `DELETE` และ `TRUNCATE` บน log

## 7. กฎการจบ (จาก มคอ.2 2566)

| กฎ | ค่า | Check id |
|---|---|---|
| หน่วยกิตรวม | ≥ 123 (นับวิชาที่ผ่านไม่ซ้ำ) | `total_credits` |
| GPAX | ≥ 2.00 (ใช้ GPAX จากสำนักทะเบียน คำนวณเองเฉพาะเมื่อไม่มี) | `gpax` |
| ระยะเวลาศึกษา | ≤ 16 ภาคการศึกษาปกติ | `max_semesters` |
| หนี้ | `financial_status = clear` | `financial_status` |
| สถานภาพ | `academic_status = normal` | `academic_status` |
| หมวดวิชา | แต่ละหมวดมีขั้นต่ำของตัวเอง นับจากวิชาที่ผ่านซึ่งจับคู่กับหมวดนั้นหรือหมวดย่อย | `category` |
| เกรดขั้นต่ำ | CS101, CS102, CS111 ≥ C (ใช้ครั้งที่ดีที่สุด) | `min_grade` |
| ค่าเฉลี่ยขั้นต่ำ | วิชาแกน 8 วิชาเฉลี่ย ≥ 2.00 | `min_average` |

- วิชาหนึ่งอยู่ได้หลายหมวด นี่คือเหตุผลที่หมวด 2.1 ต้องการ 48 หน่วยกิตทั้งที่หมวดย่อยรวมกันได้ 54 และทำไมแต่ละหมวดถูกตรวจแยกกัน ไม่ใช่ผลรวมของหมวดย่อย
- หมวดเฉพาะแผน (2.1.3.1 โครงงาน, 2.1.3.2 สหกิจ) ใช้กับแผนของนักศึกษาเท่านั้น อีกแผนแสดง "ไม่เกี่ยวข้อง"
- วิชาเลือกเสรี (หมวด 3) เป็น catch-all: วิชาที่ผ่านแต่ไม่ถูกนับในหมวดอื่น ยกเว้นรหัสศึกษาทั่วไประดับ 100 (`TU1xx`, `EL1xx`, `LAS1xx`)
- วิชาโท (หมวด 4.x) เป็นทางเลือก แสดงความคืบหน้าแต่ไม่เคยขัดการจบ
- เกรด: A–D และ S ผ่าน; F, U, W ไม่ผ่าน; I และ IP รอผล การเรียนซ้ำนับหน่วยกิตครั้งเดียว

**Logic ของผลตรวจ.** มี check ใดเป็น `unknown` → `INCOMPLETE_DATA` ไม่มีข้อที่ไม่ผ่านแต่มีข้อที่รอผล → `INCOMPLETE_DATA` ไม่มีข้อที่ไม่ผ่านและไม่มีข้อที่รอผล → `ELIGIBLE` ข้อที่ไม่ผ่านทั้งหมดอธิบายได้ด้วยข้อมูลที่ขาด (ภาคที่ขาด, เกรดที่รอผล) → `INCOMPLETE_DATA` นอกนั้น `NOT_ELIGIBLE` "ภาคที่ขาด" คือภาคปกติหลังเข้าศึกษาที่ไม่มีข้อมูลการเรียน ในขณะที่สำนักทะเบียนรายงานจำนวนภาคที่ลงทะเบียนมากกว่าจำนวนภาคที่มีข้อมูล

## 8. การตัดสินใจด้าน architecture (ADR)

แต่ละ ADR ระบุการตัดสินใจ ทางเลือกที่พิจารณา และ trade-off ที่ยอมรับ

### ADR-1 เสิร์ฟ frontend จาก S3 REST endpoint ผ่าน HTTPS

- **บริบท.** Cognito Hosted UI ต้องการ callback แบบ HTTPS และ PKCE ต้องใช้ `crypto.subtle` ซึ่งเบราว์เซอร์เปิดให้ใช้เฉพาะ secure context เว็บ V3 ใช้ S3 *website* endpoint ที่เป็น HTTP อย่างเดียว และ Learner Lab ไม่มี CloudFront
- **การตัดสินใจ.** เสิร์ฟ bucket เดิมผ่าน `https://<bucket>.s3.us-east-1.amazonaws.com/index.html` พร้อม bucket policy แบบ public-read
- **ทางเลือก.** (a) S3 website endpoint — ไม่มี HTTPS จึง login ไม่ได้ (b) CloudFront — ใช้ไม่ได้ (c) Lambda Function URL เสิร์ฟไฟล์ — ได้ HTTPS แต่เสียค่า invocation และเพิ่มโค้ด (d) Amplify Hosting — ต้องใช้ service role
- **Trade-off.** ไม่มี index document (ลิงก์ต้องระบุชื่อไฟล์), ไม่มี edge cache, ใส่ security header เองไม่ได้ (ใช้ CSP `<meta>` ใน V7), bucket ต้องเป็น public-read ยอมรับได้เพราะเว็บไม่มีความลับ ข้อมูลส่วนบุคคลมาจาก API ที่ต้อง login เท่านั้น

### ADR-2 แลกเปลี่ยนข้อมูลทะเบียนเป็น batch CSV ผ่านการอัปโหลดของเจ้าหน้าที่

- **บริบท.** สำนักทะเบียนไม่มี API ข้อมูลเปลี่ยนภาคละครั้ง เป็นข้อมูลส่วนบุคคล และโปรเจกต์ต้องแสดงพฤติกรรมเมื่อแหล่งภายนอกส่งช้าหรือส่งผิด
- **การตัดสินใจ.** เจ้าหน้าที่อัปโหลด CSV จากสำนักทะเบียนไปที่ `POST /registrar/imports` การนำเข้าเป็น idempotent (SHA-256) ตรวจรายนักศึกษา เก็บเป็น batch พร้อมสถานะและ error รายแถว และไม่แทนข้อมูลใหม่ด้วยข้อมูลเก่า logic การนำเข้า (`importBatch()`) ไม่ผูกกับช่องทางรับไฟล์
- **ทางเลือก.** (a) เรียก API ของสำนักทะเบียนทุก request — ผูก availability ไว้กับสำนักทะเบียนและ API ไม่มีอยู่จริง (b) SQL script ใน DBeaver — ไม่มีการตรวจ ไม่มีประวัติ ไม่ตรวจบทบาท (c) วางไฟล์ใน S3 + worker แบบ event-driven — ดีกว่าสำหรับไฟล์ใหญ่ แต่มีชิ้นส่วนมากกว่า
- **Trade-off.** อัปโหลดแบบ synchronous ถูกจำกัดด้วย timeout 30 วินาทีและ payload 10 MB ของ API Gateway (API จำกัดที่ 5 MB เพื่อให้อยู่ใน 6 MB ของ Lambda) ข้อมูลตัวอย่าง 1 ภาค (366 แถว) นำเข้าได้ในเวลาไม่ถึง 1 วินาทีบนเครื่อง V6 จะเปลี่ยนเป็น (c) ถ้าผลวัดแสดงว่าใกล้ขีดจำกัด

### ADR-3 ตรวจจาก snapshot ล่าสุดที่นำเข้า ผลมี 3 สถานะ

- **การตัดสินใจ.** การตรวจอ่านจาก snapshot ในฐานข้อมูลเท่านั้น ไม่เรียกสำนักทะเบียน ตอบ `ELIGIBLE`, `NOT_ELIGIBLE` หรือ `INCOMPLETE_DATA` พร้อม `dataStatus` (ภาคของข้อมูล, เวลานำเข้า, ภาคล่าสุดที่ควรมี, ข้อมูลเก่าหรือไม่, ภาคที่ขาด, วิชาที่รอผล)
- **เหตุผล.** สำนักทะเบียนล่มก็ไม่ทำให้การตรวจการจบพัง ผู้ใช้เห็นเสมอว่าข้อมูลเก่าแค่ไหน (TC1, TC2) ถ้าตอบแค่ 2 สถานะ จะต้องซ่อนข้อมูลที่ขาด ("ไม่ผ่าน") หรือพูดเกินจริง
- **Trade-off.** ผลอาจเก่าได้ถึง 1 ภาคโดยการออกแบบ และหน้าเว็บบอกไว้ชัด

### ADR-4 HTTP API พร้อม JWT authorizer; ตรวจบทบาทใน Lambda

- **การตัดสินใจ.** API Gateway HTTP API ใช้ Cognito JWT authorizer บน route ส่วนตัว frontend ส่ง **ID token** (มี `email` และ `cognito:groups`) authorizer ตรวจแค่ token ส่วน Lambda ตรวจ group และขอบเขตข้อมูล (ของตนเอง, advisee, ทั้งหมด)
- **ทางเลือก.** REST API กับ Cognito authorizer (แพงกว่า ตั้งค่ามากกว่า); Lambda authorizer (โค้ดมากกว่า latency สูงกว่า)
- **Trade-off.** logic การให้สิทธิ์อยู่ในโค้ดแอป จึงมี unit test (`auth.test.ts`) และ role matrix ครอบคลุม ชื่อ group ต้องตรงทุกตัวอักษร (`student`, `instructor`, `staff`, `coordinator`)

### ADR-5 Lambda เดียวพร้อม router ภายใน

- **การตัดสินใจ.** function เดียว deployment package เดียว (900 KB) กำหนด route ใน `functions/api.ts`
- **เหตุผล.** ตั้งค่า VPC, environment และสิทธิ์ด้วยมือที่เดียวใน V4; pool ของ cold start น้อยกว่า; ตาราง route เป็นโค้ดและ test ได้
- **Trade-off.** ทุก route ใช้ memory, timeout และ concurrency ร่วมกัน V6 แยก path ของการนำเข้าได้ถ้าผลวัดสนับสนุน
- **การเชื่อมต่อ.** pool ของ `pg` เป็น `max: 1` ต่อ execution environment จำนวน connection จึง ≤ concurrency ของ Lambda และ reserved concurrency (เช่น 20) ช่วยให้ต่ำกว่าขีดจำกัด connection ของ RDS

### ADR-6 RDS เข้าถึงได้จาก IP ของผู้พัฒนาระหว่าง V4

- **การตัดสินใจ.** RDS เป็น publicly accessible แต่ security group รับเฉพาะ security group ของ Lambda และ `/32` ของผู้พัฒนา บังคับ TLS (CA bundle อยู่ใน package, `rejectUnauthorized`)
- **เหตุผล.** ต้องโหลด requirement mapping, seed และข้อมูลทดสอบด้วย DBeaver ตลอดสัปดาห์ การทำ bastion หรือ SSM tunnel เสียเวลาและเงิน
- **Trade-off.** พื้นผิวการโจมตีกว้างขึ้นและเสียค่า public IPv4 **V5 ทำให้ RDS เป็น private** และรัน migration จาก Lambda ใน VPC

### ADR-7 ฐานข้อมูล Single-AZ พร้อม backup แทน Multi-AZ

- **การตัดสินใจ.** Single-AZ `db.t4g.micro` (หรือ `db.t3.micro`) automated backup 7 วันพร้อม PITR และ `pg_dump` รายสัปดาห์เก็บไว้นอก AWS (เครดิตหมดแล้วบัญชีถูกลบ)
- **เป้าหมาย.** RPO ≤ 5 นาทีสำหรับความเสียหายระดับ AZ (PITR) และ ≤ 7 วันสำหรับกรณีบัญชีหาย (dump รายสัปดาห์) RTO ประมาณ 30–60 นาที (restore + แก้ environment ของ Lambda)
- **เหตุผล.** Learner Lab ไม่อนุญาต Multi-AZ และทำให้ค่าใช้จ่ายเป็นสองเท่า ระบบเน้นอ่าน การตรวจการจบหยุดชั่วคราวช่วงสั้นยอมรับได้ และหน้าสาธารณะยังใช้งานได้จาก cache ของเบราว์เซอร์

### ADR-8 Password ของฐานข้อมูลใน environment variable ของ Lambda

- **การตัดสินใจ.** `DATABASE_URL` อยู่ใน environment ของ Lambda (เข้ารหัสขณะเก็บด้วย KMS key ที่ AWS จัดการ)
- **ทางเลือก.** Secrets Manager — Lambda ใน VPC ต้องมี NAT gateway (~$32/เดือน) หรือ interface endpoint (~$7/เดือน) ถึงจะเรียกได้
- **Trade-off.** ใครก็ตามที่เข้า console ของ function ได้จะอ่าน password ได้ V5 ให้ CloudFormation resolve secret ตอน deploy

### ADR-9 ระบุตัวตนด้วยอีเมลที่ยืนยันแล้ว จับคู่กับรายชื่อจากสำนักทะเบียน

- **การตัดสินใจ.** CSV จากสำนักทะเบียนมี `email` (นักศึกษา) และ `advisor_email` นักศึกษาเห็นข้อมูลที่อีเมลตรงกับอีเมล Cognito ที่ยืนยันแล้ว อาจารย์เห็นนักศึกษาที่ `advisor_email` ตรงกับของตน เจ้าหน้าที่เห็นทุกคน สิทธิ์เป็น union ของทุก group ที่ผู้ใช้อยู่
- **เหตุผล.** ไม่ต้องดูแล custom attribute หรือตาราง mapping ข้อมูลทะเบียนมาก่อนที่นักศึกษาจะ login ครั้งแรกได้ (ตาราง `students` ของ V3 ที่ใช้ `user_id` เป็น key ทำแบบนี้ไม่ได้)
- **Trade-off.** การเปลี่ยนอีเมลต้องมาทางไฟล์ของสำนักทะเบียน อีเมลที่ยังไม่ยืนยันถูกปฏิเสธ

### ADR-10 Q&A ด้วย FAQ ที่ curate และการค้นแบบ keyword containment ไม่ใช้ LLM

- **การตัดสินใจ.** FAQ มีรายการ keyword คำถามจะ match เมื่อมี keyword อยู่ในคำถาม (ภาษาไทยไม่มีช่องว่าง การตัดคำจึงไม่น่าเชื่อถือ) รหัสและชื่อวิชาในคำถามจะแสดงวิชานั้น คำถามที่ไม่มีคำตอบถูกเก็บไว้
- **ทางเลือก.** ความคล้ายด้วย `pg_trgm` (แย่กับ keyword ภาษาไทยสั้น ๆ), LLM (ค่าใช้จ่าย, เสี่ยงตอบผิดเรื่องกฎทางการ, ใช้ใน lab ได้ไม่แน่นอน)
- **Trade-off.** ความครอบคลุมขึ้นกับการ curate V7 วางแผนเพิ่ม workflow การตอบ และใช้คำถามที่เก็บไว้ปรับปรุง FAQ

### ADR-11 Audit trail ด้วย trigger ของ Postgres และ optimistic locking

- **การตัดสินใจ.** trigger บน 7 ตารางหลักสูตรเขียนค่าเก่าและใหม่ ผู้แก้ (จาก `app.actor_*` ที่ API ตั้ง) และ source log เป็น append-only (trigger ปฏิเสธ UPDATE/DELETE/TRUNCATE) แถวที่แก้ได้มี `version` และการเขียนทับข้อมูลเก่าได้ 409
- **เหตุผล.** จับการเปลี่ยนแปลงจากทุกช่องทาง รวมถึง DBeaver และลืมใส่ใน endpoint ใหม่ไม่ได้
- **Trade-off.** logic ในฐานข้อมูลมองเห็นยากกว่า จึงบันทึกไว้ที่นี่และใน migration

### ADR-12 มาตรการความพร้อมใช้งานฝั่ง client

- **การตัดสินใจ.** ทุก fetch มี timeout; GET retry แบบ exponential backoff เมื่อ network error, 429, 502–504; GET สาธารณะเก็บสำเนาล่าสุดใน `localStorage` และแสดงพร้อมแถบ "ข้อมูลอาจไม่เป็นปัจจุบัน" ระหว่างระบบล่ม; ทุกสถานะมีข้อความภาษาไทย; `/health` ตรวจ DB; CloudWatch alarm ส่งอีเมลถึงผู้พัฒนา
- **ไม่ cache.** ข้อมูลส่วนบุคคล (ผลตรวจการจบ) ไม่ถูก cache ในเบราว์เซอร์

## 9. ค่าใช้จ่าย (us-east-1, โดยประมาณ)

| รายการ | ราคาต่อหน่วย | เปิด 24 ชม. | หมายเหตุ |
|---|---|---|---|
| RDS `db.t4g.micro` single-AZ | ~$0.016/ชม. | ~$0.38/วัน | หยุดเมื่อไม่ใช้ และจะเปิดเองหลัง 7 วัน |
| RDS storage 20 GB gp3 | ~$0.08/GB-เดือน | ~$0.05/วัน | คิดเงินแม้หยุดอยู่ |
| Public IPv4 ของ RDS | $0.005/ชม. | $0.12/วัน | ตัดออกใน V5 |
| Lambda, API Gateway, S3, Cognito, CloudWatch | free tier / ไม่กี่เซนต์ | < $0.05/วัน | ที่ปริมาณ traffic ระดับทดสอบ |
| **รวม** | | **≈ $0.60/วัน** | ≈ $18/เดือนถ้าไม่หยุดเลย; อยู่ใน $50 สบายถ้าหยุด RDS ระหว่าง session |

## 10. สรุปด้าน security

- Token: authorization code + PKCE, ตรวจ `state`, ID token อยู่ใน `sessionStorage` (ล้างเมื่อหมดอายุ), ไม่มี client secret
- API: JWT authorizer, ชื่อ group ตรงทุกตัว, ต้องยืนยันอีเมล, ตรวจขอบเขตข้อมูลทุก request, CORS allow-list (`ALLOWED_ORIGINS`), stage throttling
- ข้อมูล: TLS ไป RDS พร้อมตรวจ CA, log เก็บข้อมูลน้อยที่สุด (ไม่มี token ไม่มีเนื้อหา CSV), response ที่มีข้อมูลส่วนบุคคลส่ง `Cache-Control: no-store`
- Frontend: แสดงข้อมูลจาก API ด้วย `textContent`; ลิงก์ใน FAQ จำกัดเฉพาะหน้าในเว็บนี้
- ช่องโหว่ที่รู้ (แก้ในเวอร์ชันถัดไป): RDS endpoint สาธารณะ (V5), password ใน environment (V5), ไม่มี CSP (V7), ไม่มี rate limit ต่อผู้ใช้ (V7)

## 11. นอกขอบเขตของ V4

สถิติการใช้งาน FR9, workflow การตอบ Q&A, infrastructure as code, การนำเข้าแบบ asynchronous, ผลตรวจแบบ precompute, การปรับ k6 เกินกว่า baseline ดู `document/v5`–`v7`
