# Architecture V7 — Integrated System (ฉบับสุดท้าย)

กลุ่ม 12 · CS361 · ระบบข้อมูลหลักสูตรและตรวจสอบการสำเร็จการศึกษา

| | |
|---|---|
| สถานะ | โค้ดเสร็จ (PR #139–#142) รอผลรันจริงบน Learner Lab |
| Issues | #128–#138 (milestone V7) |
| เอกสารที่เกี่ยวข้อง | `document/v4/architecture-v4.md` (ADR V4), `document/v5/`, `document/v6/`, `document/final/evidence-index.md` |

## 1. ระบบโดยสรุป

ระบบช่วยให้ผู้ใช้ทั่วไปค้นข้อมูลหลักสูตร ให้นักศึกษาตรวจสอบว่าจบได้หรือยังจากข้อมูลสำนักทะเบียน ให้อาจารย์และเจ้าหน้าที่ตรวจนักศึกษาในความดูแล และให้ผู้ดูแลหลักสูตรแก้ไขข้อมูลโดยมีประวัติตรวจสอบได้

| FR | สถานะ V7 | ที่อยู่ในระบบ |
|---|---|---|
| FR1 ดูและค้นหาหลักสูตร แผน รายวิชา วิชาบังคับก่อน เงื่อนไขจบ | ทำได้ | `courses.html`, `program.html`, `GET /curriculum/...` |
| FR2 ถามคำถามและได้คำตอบหรือข้อมูลที่เกี่ยวข้อง | ทำได้ (FAQ + ค้นรายวิชา ไม่ใช้ LLM) แต่ workflow การตอบคำถามที่ค้างเป็น future work | `qa.html`, `GET /qa/search`, `POST /qa/questions` |
| FR3 login + สิทธิ์ตามบทบาท | ทำได้ | Cognito + JWT authorizer + การตรวจ role/scope ใน Lambda |
| FR4 นักศึกษาตรวจสถานะการจบของตนเอง | ทำได้ | `graduation-requirements.html`, `GET /graduation/me` |
| FR5 อาจารย์และเจ้าหน้าที่ตรวจนักศึกษา | ทำได้ | `graduation-status.html` |
| FR6 นำเข้าข้อมูลสำนักทะเบียน | ทำได้ (batch CSV ผ่าน staff) แต่ async import เป็น future work | `registrar-import.html`, `POST /registrar/imports` |
| FR7 แก้ไขข้อมูลหลักสูตร | ทำได้ | `curriculum-edit.html` |
| FR8 ประวัติการแก้ไข | ทำได้ | trigger + `GET /audit/curriculum-changes` |
| FR9 สถิติการใช้งาน | ทำได้ (V7) | `stats.html`, `GET /stats/summary`, `usage_events` |

**ข้อจำกัดที่เหลือ**
- ไม่มีข้อมูลหรือ API จริงของสำนักทะเบียน (ใช้ข้อมูลสังเคราะห์)
- ไม่มี hostname ของตัวเองหรือ CloudFront (ข้อจำกัดของ Learner Lab)
- single-AZ
- หลักสูตร cnc ยังไม่มีเกณฑ์จบในระบบ

## 2. Architecture diagram V7 (components, data flow, trust boundaries)

```mermaid
flowchart LR
  subgraph INTERNET["Internet (untrusted)"]
    U["Browser<br/>guest · student · instructor · staff · coordinator"]
    REG["สำนักทะเบียน<br/>CSV export (ไม่มี API)"]
  end

  subgraph AWS["AWS account (Learner Lab, us-east-1) - IAM: LabRole only"]
    S3["S3 site (REST endpoint, HTTPS)<br/>HTML/JS + CSP meta<br/>config.js from stack outputs"]
    COG["Cognito user pool<br/>4 groups · Hosted UI + PKCE"]
    API["API Gateway HTTP API<br/>JWT authorizer (private routes)<br/>throttling · CORS · access log"]
    EB["EventBridge rule<br/>weekly"]
    CW["CloudWatch<br/>logs · alarms"] --> SNS["SNS email"]
    SM["Secrets Manager<br/>master + app_api passwords"]
    subgraph VPC["Default VPC - private trust zone"]
      L["Lambda api<br/>router · role & scope checks<br/>graduation engine · cache"]
      D["Lambda db-admin<br/>migrate · purge · verify"]
      RDS[("RDS PostgreSQL 16<br/>private · TLS · encrypted<br/>backups 7 d · snapshot on delete")]
    end
  end

  U -- "1 HTTPS GET pages" --> S3
  U -- "2 sign-in (code + PKCE)" --> COG
  COG -- "ID token" --> U
  U -- "3 HTTPS + Bearer ID token" --> API
  API -- "verify JWT (JWKS)" --> COG
  API -- "4 invoke" --> L
  L -- "5 TLS as app_api (least privilege)" --> RDS
  D -- "TLS as master" --> RDS
  EB -- "purge-usage" --> D
  REG -. "CSV via staff upload (FR6)" .-> U
  SM -. "resolved at deploy (CloudFormation)" .-> L
  SM -. "resolved at deploy" .-> D
  L -. "JSON logs" .-> CW
  API -. "5xx metrics" .-> CW
```

**Trust boundaries**

| ขอบเขต | สิ่งที่ตรวจที่ขอบ | ใครข้ามได้ |
|---|---|---|
| Internet → S3 | อ่านอย่างเดียว (bucket policy `s3:GetObject`) และ CSP จำกัด script ให้มาจาก origin ตัวเอง | ทุกคน |
| Internet → HTTP API | route private ต้องมี ID token ที่ Cognito ลงนาม (issuer + audience) มี throttling | ทุกคน (public), ผู้ใช้ที่ login (private) |
| HTTP API → Lambda | Lambda ตรวจ group ซ้ำ (exact match) และตรวจ scope ของข้อมูล (ของตนเอง / advisee / ทั้งหมด) | request ที่ผ่าน authorizer |
| Lambda → RDS | security group (เฉพาะ Lambda SG), TLS, role `app_api` ที่ทำ DDL และแก้ audit log ไม่ได้ | Lambda ใน VPC เท่านั้น |
| Operator → AWS | credentials ของ Learner Lab (4 ชั่วโมง) + CloudShell ไม่มี key ใน repo หรือใน CI | ผู้พัฒนา |

## 3. Critical user journey แบบ end-to-end (TC1: นักศึกษาตรวจการจบ)

```mermaid
sequenceDiagram
  autonumber
  actor S as นักศึกษา
  participant W as S3 site
  participant C as Cognito
  participant A as HTTP API
  participant L as Lambda api
  participant DB as RDS (app_api)
  S->>W: เปิด graduation-requirements.html
  W-->>S: HTML + pages/*.js (CSP)
  S->>C: Hosted UI, code + PKCE
  C-->>S: ID token (email, cognito:groups=student)
  S->>A: GET /graduation/me (Bearer)
  A->>A: ตรวจลายเซ็น issuer audience และวันหมดอายุ
  A->>L: event + JWT claims
  L->>L: requireRole(student) + อีเมลที่ยืนยันแล้ว
  L->>DB: หานักศึกษาจากอีเมล + ผลการเรียน (snapshot ล่าสุด)
  L->>L: เกณฑ์จบ + ชื่อวิชาจาก cache (V6)
  L->>L: auditGraduation → ELIGIBLE / NOT_ELIGIBLE / INCOMPLETE_DATA
  L->>DB: INSERT usage_events (graduation_check, role, verdict) ไม่มีตัวตน
  L-->>S: ผล + เงื่อนไขที่ยังไม่ผ่าน + ความสดของข้อมูล (no-store)
```

**สถานการณ์ใช้งานหลักอื่น**
- **TC2:** อาจารย์เห็นเฉพาะ advisee ถ้าข้อมูลภาคการศึกษาขาด ระบบตอบ `INCOMPLETE_DATA` พร้อมบอกว่าภาคไหนขาด
- **FR6:** เจ้าหน้าที่ import CSV
  - idempotent ด้วย SHA-256
  - นักศึกษาที่มีแถวผิดถูกปฏิเสธทั้งคน
  - ไม่ทับข้อมูลที่ใหม่กว่า
- **FR7/FR8:** ผู้ดูแลหลักสูตรแก้แผน
  - version ป้องกันการแก้ทับกัน (409)
  - trigger เขียน audit log พร้อมอีเมลผู้แก้

## 4. Architecture evolution (จุดเปลี่ยนสำคัญ V1–V7)

| เวอร์ชัน | Architecture | แรงผลักดัน |
|---|---|---|
| V1 | หน้าเว็บ static บน S3 website endpoint | แสดงข้อมูลหลักสูตร |
| V2 | + API Gateway + Lambda + RDS PostgreSQL | ข้อมูลต้องค้นได้และแก้ได้จากที่เดียว (FR1) |
| V3 | + Cognito, บทบาท, หน้าแก้หลักสูตร | ต้องแยกสิทธิ์ (FR3, FR7) |
| **V4 (จุดเปลี่ยนที่ 1)** | เว็บผ่าน S3 **HTTPS REST endpoint**, HTTP API + **JWT authorizer**, Lambda เดียวมี router, **batch CSV import**, **graduation engine 3 สถานะ**, audit trigger | ตรวจจบจากข้อมูลภายนอกที่อาจไม่ครบ (TC1/TC2) และ PKCE ต้องใช้ HTTPS |
| **V5 (จุดเปลี่ยนที่ 2)** | **IaC (SAM 2 stack)**, **RDS private**, migration ผ่าน Lambda, secret จาก Secrets Manager, CI | สร้างซ้ำได้ ลด drift และลด attack surface |
| V6 | **เก็บ architecture เดิม** แต่เพิ่ม cache ใน Lambda + Cache-Control, esbuild bundle, เลือก memory จากผลวัด (precompute และ async import ถูกพิจารณาแล้วเลื่อนออกไป) | ผลวัด critical path |
| **V7 (จุดเปลี่ยนที่ 3)** | FR9 (`usage_events` แบบไม่เก็บตัวตน), EventBridge purge, **least-privilege DB role**, CSP, restore drill | ครบ requirement + security/reliability review |

## 5. ADR index V4–V7

| ADR | เรื่อง | ทางเลือกที่ไม่เลือก | Trade-off หลัก | สถานะ | หลักฐาน |
|---|---|---|---|---|---|
| V4-1 | เว็บผ่าน S3 REST endpoint แบบ HTTPS | CloudFront (ไม่มีใน lab), S3 website (HTTP) | ไม่มี edge cache, ใช้ URL ยาว | ใช้อยู่ | E01 |
| V4-2 | แลกข้อมูลทะเบียนเป็น batch CSV ผ่าน staff | เรียก API ทะเบียนสด, รัน SQL มือ | ข้อมูลสดเท่าที่ import ล่าสุด | ใช้อยู่ | E25 |
| V4-3 | ตรวจจบจาก snapshot ล่าสุด ผล 3 สถานะ | ผล 2 สถานะ | ต้องอธิบาย INCOMPLETE_DATA ให้ผู้ใช้ | ใช้อยู่ | E21, E22 |
| V4-4 | HTTP API + JWT authorizer, ตรวจ role ใน Lambda | REST API + Cognito authorizer, Lambda authorizer | ตรรกะสิทธิ์อยู่ในโค้ด (มี test) | ใช้อยู่ | E21 |
| V4-5 | Lambda เดียว + router ภายใน | function ต่อ route | ทุก route ใช้ memory/timeout เดียวกัน | ใช้อยู่ (V6 ยืนยันว่ายังเหมาะ) | E15 |
| V4-6 | RDS public + SG จำกัด | bastion | attack surface | **ถูกแทนด้วย V5-3** | — |
| V4-7 | single-AZ + backup/PITR | Multi-AZ (ไม่มีใน lab) | RTO หลายนาที | ใช้อยู่ + restore drill (V7) | E27 |
| V4-8 | password ใน env ของ Lambda | Secrets Manager ตอน runtime | อ่านได้จาก config | **ถูกแทนด้วย V5-4** | — |
| V4-9 | ระบุตัวตนด้วยอีเมลที่ยืนยันแล้ว | custom attribute, ตาราง mapping | อีเมลต้องตรงกับข้อมูลทะเบียน | ใช้อยู่ | E21 |
| V4-10 | Q&A ไม่ใช้ LLM | LLM, pg_trgm | ครอบคลุมเท่าที่ curate | ใช้อยู่ | — |
| V4-11 | Audit ด้วย trigger + optimistic locking | log ใน application | ตรรกะอยู่ใน DB | ใช้อยู่ (V7 เพิ่ม role ที่แก้ log ไม่ได้) | E26 |
| V4-12 | availability ฝั่ง client (timeout, retry, cache สำรอง) | — | ข้อมูลอาจเก่าตอนระบบล่ม | ใช้อยู่ | E23 |
| V5-1 | AWS SAM | CDK, Terraform | IAM แบบ least privilege ไม่ได้ | ใช้อยู่ | E06 |
| V5-2 | 2 stack ตาม lifecycle | 1 หรือ 4 stack | Cognito อยู่กับ app | ใช้อยู่ | E10 |
| V5-3 | RDS private + db-admin migration | bastion, public ชั่วคราว | DBeaver เข้าไม่ได้ | ใช้อยู่ | E12 |
| V5-4 | secret แบบ dynamic reference | NAT/endpoint + runtime fetch | อ่านได้จาก config | ใช้อยู่ | E06 |
| V5-5 | deploy จาก CloudShell, CI อย่างเดียว | CD จาก GitHub | ยังต้องมีคนสั่ง deploy | ใช้อยู่ | E08, E09 |
| V6-1 | วัดด้วย k6 + Logs Insights | JMeter, Artillery | วัดได้ไม่เกิน throttle | ใช้อยู่ | E13 |
| V6-2 | esbuild bundle | layer | log อ่านยากขึ้น | ตัดสินจากผล | E16, E19 |
| V6-3 | cache ใน Lambda + Cache-Control | precompute, ElastiCache | อาจเก่า ≤ 5 นาที | ตัดสินจากผล | E17 |
| V6-4 | เลือก memory จากผลวัด | ค่าคงที่ | — | ตัดสินจากผล | E18 |
| V7-1 | สถิติใน PostgreSQL ไม่เก็บตัวตน | CloudWatch metrics, analytics ภายนอก | ไม่รู้ว่าใครใช้ (ตั้งใจ) | ใช้อยู่ | E28 |
| V7-2 | EventBridge **rule** ลบข้อมูลเก่า | EventBridge Scheduler (ต้องมี role) | ความถี่หยาบ | ใช้อยู่ | — |
| V7-3 | DB role `app_api` เป็นขอบเขต least privilege | IAM ที่แคบกว่า (ทำไม่ได้) | ต้องดูแล grant | ใช้อยู่ | E26 |
| V7-4 | CSP ผ่าน `<meta>` | header จาก CDN (ไม่มี) | `frame-ancestors` ใช้ใน meta ไม่ได้ | ใช้อยู่ | E22 |
| V7-5 | กู้คืนด้วย snapshot + IaC | Multi-AZ, read replica | RTO เป็นนาที | ใช้อยู่ | E27 |

## 6. Well-Architected review (6 pillars)

| Pillar | สิ่งที่ออกแบบหรือทำ | หลักฐาน | ช่องว่างที่รู้ |
|---|---|---|---|
| Operational Excellence | IaC + deploy คำสั่งเดียว, CI ทุก PR, JSON log ต่อ request, alarms + SNS, log ทุก script เป็นหลักฐาน | E06–E12, E08 | ยังไม่มี dashboard รวม, deploy ยังต้องสั่งเอง |
| Security | JWT authorizer + ตรวจ role/scope ซ้ำใน Lambda, RDS private + TLS, secret ไม่อยู่ใน repo, DB role least privilege, audit log append-only, CSP, สถิติไม่เก็บตัวตน, `no-store` บนข้อมูลส่วนบุคคล | E21, E26, E22 | IAM ได้แค่ LabRole, password อ่านได้จาก Lambda config, ไม่มี WAF |
| Reliability | ตรวจจบจาก snapshot (ทะเบียนล่มก็ยังตรวจได้), import ไม่ทับข้อมูลดี, cache สำรองฝั่ง client, `/health` + alarm, backup 7 วัน + snapshot + restore drill, rebuild จาก IaC | E23, E25, E27, E10 | single-AZ, RTO เป็นนาที |
| Performance Efficiency | วัด critical path, cache ข้อมูลอ้างอิง, bundle, เลือก memory จากผล | E15–E19 | ทดสอบได้ไม่เกิน throttle และ concurrency ของ lab |
| Cost Optimization | serverless คิดตามการใช้, ตัด public IPv4 ของ RDS, หยุด RDS เมื่อไม่ใช้, cost model ต่อ 1,000 request | E20 | RDS เป็นต้นทุนคงที่หลัก (ทางเลือกในบัญชีจริง: Aurora Serverless v2) |
| Sustainability | ไม่มี server รันค้าง (Lambda), ลบข้อมูลสถิติเก่าอัตโนมัติ, log เก็บ 14 วัน | — | RDS รันตลอดเวลา |

**Strongest Pillar (สำหรับ 4 ธ.ค.):** เลือกหลังได้ผลจริง ตัวเลือกหลักคือ **Reliability**
- **ทางเลือกที่พิจารณา:**
  - เรียก API ทะเบียนสด: ระบบล่มตามทะเบียน
  - ตอบแค่ผ่าน/ไม่ผ่าน: ซ่อนข้อมูลที่ขาด
  - Multi-AZ: ใช้ไม่ได้ใน lab
- **หลักฐานที่ให้เพื่อนทดลอง:** หยุด RDS แล้วดูหน้าเว็บกับ alarm, import ไฟล์เสีย, ผล restore drill
- **ด้านรอง:** Security (access matrix + `verify-app-role`)

## 7. Learner Lab เทียบกับ production

| ใน Learner Lab | ใน production จะเปลี่ยนเป็น |
|---|---|
| S3 REST endpoint | CloudFront + custom domain + security headers + WAF |
| LabRole ทุก function | role แยกต่อ function (least privilege) |
| deploy จาก CloudShell | GitHub OIDC + CD pipeline |
| single-AZ + snapshot | Multi-AZ หรือ Aurora |
| secret resolve ตอน deploy | Secrets Manager ตอน runtime ผ่าน VPC endpoint หรือ RDS IAM auth |
| batch CSV ผ่าน staff | ไฟล์จากระบบทะเบียนลง S3 + event-driven import + DLQ |

## 8. Future work

- precompute ผลตรวจจบตอน import (ถ้าโหลดเพิ่ม)
- async import ผ่าน S3 + DLQ (ไฟล์ใหญ่เกิน 5 MB)
- workflow ตอบคำถามที่ค้าง (FR2)
- เกณฑ์จบของหลักสูตร cnc
- dashboard CloudWatch
- ส่วน production ในข้อ 7
