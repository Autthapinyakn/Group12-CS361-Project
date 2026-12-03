# Architecture V7 — Integrated System (ฉบับสุดท้าย)

กลุ่ม 12 · CS361 · ระบบข้อมูลหลักสูตรและตรวจสอบการสำเร็จการศึกษา

| | |
|---|---|
| สถานะ | ฉบับสุดท้าย: โค้ด merge แล้ว (PR #144 และแก้ไขต่อใน #145–#148) และรันจริงบน AWS Learner Lab ครบแล้วระหว่าง 29 พ.ย. – 1 ธ.ค. 2569 หลักฐานอยู่ใน `evidence/` ตาม Evidence Index |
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
| FR6 นำเข้าข้อมูลสำนักทะเบียน | บางส่วน: batch CSV ผ่านเจ้าหน้าที่ (ไม่มี API ทะเบียนจริง) import แบบ async เป็น future work | `registrar-import.html`, `POST /registrar/imports` |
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
| V4-1 | เว็บผ่าน S3 REST endpoint แบบ HTTPS | CloudFront (ไม่มีใน lab), S3 website (HTTP) | ไม่มี edge cache, ใช้ URL ยาว | ใช้อยู่ | — |
| V4-2 | แลกข้อมูลทะเบียนเป็น batch CSV ผ่าน staff | เรียก API ทะเบียนสด, รัน SQL มือ | ข้อมูลสดเท่าที่ import ล่าสุด | ใช้อยู่ | E18 |
| V4-3 | ตรวจจบจาก snapshot ล่าสุด ผล 3 สถานะ | ผล 2 สถานะ | ต้องอธิบาย INCOMPLETE_DATA ให้ผู้ใช้ | ใช้อยู่ | E14, E15 |
| V4-4 | HTTP API + JWT authorizer, ตรวจ role ใน Lambda | REST API + Cognito authorizer, Lambda authorizer | ตรรกะสิทธิ์อยู่ในโค้ด (มี test) | ใช้อยู่ | E14 |
| V4-5 | Lambda เดียว + router ภายใน | function ต่อ route | ทุก route ใช้ memory/timeout เดียวกัน | ใช้อยู่ (V6 ยืนยันว่ายังเหมาะ) | E08 |
| V4-6 | RDS public + SG จำกัด | bastion | attack surface | **ถูกแทนด้วย V5-3** | — |
| V4-7 | single-AZ + backup/PITR | Multi-AZ (ไม่มีใน lab) | RTO หลายนาที | ใช้อยู่ + restore drill (V7) | E20 |
| V4-8 | password ใน env ของ Lambda | Secrets Manager ตอน runtime | อ่านได้จาก config | **ถูกแทนด้วย V5-4** | — |
| V4-9 | ระบุตัวตนด้วยอีเมลที่ยืนยันแล้ว | custom attribute, ตาราง mapping | อีเมลต้องตรงกับข้อมูลทะเบียน | ใช้อยู่ | E14 |
| V4-10 | Q&A ไม่ใช้ LLM | LLM, pg_trgm | ครอบคลุมเท่าที่ curate | ใช้อยู่ | — |
| V4-11 | Audit ด้วย trigger + optimistic locking | log ใน application | ตรรกะอยู่ใน DB | ใช้อยู่ (V7 เพิ่ม role ที่แก้ log ไม่ได้) | E19 |
| V4-12 | availability ฝั่ง client (timeout, retry, cache สำรอง) | — | ข้อมูลอาจเก่าตอนระบบล่ม | ใช้อยู่ | E16 |
| V5-1 | AWS SAM | CDK, Terraform | IAM แบบ least privilege ไม่ได้ | ใช้อยู่ | E01 |
| V5-2 | 2 stack ตาม lifecycle | 1 หรือ 4 stack | Cognito อยู่กับ app | ใช้อยู่ | E04 |
| V5-3 | RDS private + db-admin migration | bastion, public ชั่วคราว | DBeaver เข้าไม่ได้ | ใช้อยู่ | E05 |
| V5-4 | secret แบบ dynamic reference | NAT/endpoint + runtime fetch | อ่านได้จาก config | ใช้อยู่ | E01 |
| V5-5 | deploy จาก CloudShell, CI อย่างเดียว | CD จาก GitHub | ยังต้องมีคนสั่ง deploy | ใช้อยู่ | E02, E03 |
| V6-1 | วัดด้วย k6 + Logs Insights | JMeter, Artillery | วัดได้ไม่เกิน throttle | ใช้อยู่ | E06 |
| V6-2 | esbuild bundle | layer | log อ่านยากขึ้น | ตัดสินจากผล | E09, E12 |
| V6-3 | cache ใน Lambda + Cache-Control | precompute, ElastiCache | อาจเก่า ≤ 5 นาที | ตัดสินจากผล | E10 |
| V6-4 | เลือก memory จากผลวัด | ค่าคงที่ | — | ตัดสินจากผล | E11 |
| V7-1 | สถิติใน PostgreSQL ไม่เก็บตัวตน | CloudWatch metrics, analytics ภายนอก | ไม่รู้ว่าใครใช้ (ตั้งใจ) | ใช้อยู่ | E21 |
| V7-2 | EventBridge **rule** ลบข้อมูลเก่า | EventBridge Scheduler (ต้องมี role) | ความถี่หยาบ | ใช้อยู่ | — |
| V7-3 | DB role `app_api` เป็นขอบเขต least privilege | IAM ที่แคบกว่า (ทำไม่ได้) | ต้องดูแล grant | ใช้อยู่ | E19 |
| V7-4 | CSP ผ่าน `<meta>` | header จาก CDN (ไม่มี) | `frame-ancestors` ใช้ใน meta ไม่ได้ | ใช้อยู่ | E15 |
| V7-5 | กู้คืนด้วย snapshot + IaC | Multi-AZ, read replica | RTO เป็นนาที | ใช้อยู่ | E20 |

## 6. Well-Architected review (6 pillars)

สถานะหลักฐาน ณ 1 ธ.ค. 2569: ✅ = มี log หรือไฟล์จากการรันจริงบน AWS แล้ว (ทุกรายการในตารางนี้รันจริงครบแล้ว)

### 6.1 สรุปราย pillar

| Pillar | สิ่งที่ออกแบบหรือทำ | หลักฐานจริง | ช่องว่างที่รู้ |
|---|---|---|---|
| **Operational Excellence** | IaC 2 stack + deploy คำสั่งเดียว, CI ทุก PR, JSON log ต่อ request (`ms`, `dbMs`, `queries`, `cold`), alarms + SNS, ทุก script เขียน log เป็นหลักฐาน | ✅ deploy 829 s, rebuild จาก DB ว่าง 797 s, teardown 1,745 s (E03, E04), CI (E02), migration history (E05) | deploy ยังต้องสั่งเองจาก CloudShell, ยืนยัน SNS และสร้าง test users ยังทำมือ, ยังไม่มี dashboard รวม |
| **Security** | JWT authorizer + ตรวจ role ซ้ำใน Lambda, RDS private + บังคับ TLS, secret ไม่อยู่ใน repo, DB role `app_api` least privilege, audit log append-only, CSP, สถิติไม่เก็บตัวตน | ✅ access matrix 14 route × 6 บทบาท failures 0 ทั้งก่อนและหลัง rebuild รวม token ปลอม → 401 (E14), `PubliclyAccessible: False` + `rds.force_ssl = 1` (E03, E05) · ✅ `verify-app-role` 8/8: `app_api` ทำ DDL, แก้ audit log และ migration history ไม่ได้ (E19) | IAM ได้แค่ LabRole, password อ่านได้จาก Lambda config, ไม่มี WAF |
| **Reliability** | ตรวจจบจากข้อมูลที่ import แล้ว (ทะเบียนล่มก็ยังตรวจได้), import แบบ all-or-nothing ต่อคน, `/health` + alarm, backup 7 วัน + final snapshot ตอนลบ, rebuild จาก IaC, throttle แทนการล่ม | ✅ rebuild ทั้งระบบภายใน ~47 นาที (E04), final snapshot ถูกสร้างตอน teardown (E04), step load 5→40 rps ได้ 429 = 558 และ **5xx = 0** (E17) · ✅ import ไฟล์เสีย: 422 `failed` / 201 `partial` และข้อมูลเดิมของนักศึกษาที่ถูกปฏิเสธไม่เปลี่ยน (E18) · ✅ หยุด RDS: `/health` 503 ใน 32 s, alarm ใน 2 นาที 21 s, หน้าสาธารณะแสดงสำเนาที่บันทึกไว้, กลับมา 200 ใน 212 s หลังเปิด RDS (E16) · ✅ restore drill: RTO 875 s, RPO = ข้อมูลหลัง snapshot หาย (marker A อยู่ B หาย), e2e หลัง restore failures 0 (E20) | single-AZ, RTO เป็นนาที |
| **Performance Efficiency** | วัด critical path ก่อนแก้, cache ข้อมูลอ้างอิงใน Lambda, esbuild bundle, เลือก memory จากผล | ✅ วัดครบ 5 ขั้น (E08–E12): query ลดครึ่ง, Lambda billed −33%, หน้าสาธารณะ p99 −44%, init −18% | ทดสอบได้ไม่เกิน throttle 20 rps, ~20 ms ของ latency เป็นเครือข่ายที่ลดไม่ได้ |
| **Cost Optimization** | serverless คิดตามการใช้, ตัด public IPv4 ของ RDS, หยุด RDS เมื่อไม่ใช้, cost model จาก billed duration จริง, เลือก 512 MB แทน 1024 | ✅ cost model ต่อ 1,000 request จากผลวัด (E13): ต้นทุนแปรผัน ~$0.13 ต่อ 100,000 request เทียบต้นทุนคงที่ ~$15.3/เดือน | RDS เป็นต้นทุนเกือบทั้งหมด (ทางเลือกในบัญชีจริง: Aurora Serverless v2) |
| **Sustainability** | ไม่มี server รันค้าง (Lambda), cache ลดงานของ DB, ลบข้อมูลสถิติเก่าอัตโนมัติ, log เก็บ 14 วัน | ✅ RDS CPU เฉลี่ยลดจาก 6.9% เป็น 5.5% หลังเปิด cache (E10) | RDS รันตลอดเวลา |

### 6.2 Trade-off ที่เลือกโดยตั้งใจ

| Trade-off | เลือก | ยอมเสีย | หลักฐาน |
|---|---|---|---|
| Performance ↔ ความสดของข้อมูล | cache ข้อมูลหลักสูตร 5 นาที | environment อื่นเห็นหลักสูตรเก่าได้ถึง 5 นาทีหลังแก้ | E10 |
| Performance ↔ Cost | 512 MB | p99 ของการตรวจการจบ 84 ms แทน 47 ms ที่ 1024 MB | E11, E13 |
| Reliability ↔ ความถูกต้อง | INCOMPLETE_DATA เมื่อข้อมูลขาด | ไม่ได้คำตอบผ่าน/ไม่ผ่านทันที | E15 |
| Availability ↔ Protection | throttle 20 rps ตอบ 429 | ผู้ใช้ที่เกินโควตาต้องลองใหม่ | E17 |
| Security ↔ ความสะดวกใน Learner Lab | resolve secret ตอน deploy | password อ่านได้จาก Lambda config | ADR V5 |
| Reliability ↔ Cost | single-AZ + snapshot | RTO เป็นนาที | E04, E20 |

### 6.3 Strongest Pillar (สำหรับ 4 ธ.ค.)

**เลือก Reliability** เพราะหลักฐาน E16, E18, E20 รันจริงผ่านครบแล้ว (หยุด RDS → 503 ใน 32 s + alarm ใน 2 นาที 21 s + หน้าสาธารณะใช้สำเนา; ไฟล์เสียไม่ทับข้อมูลเดิม; restore จาก snapshot RTO 875 s) ส่วน Performance Efficiency เป็นตัวสำรองที่พร้อมเช่นกัน

| ตัวเลือก | หลักฐานที่มีแล้ว | ยังขาด | จุดเด่นตอนนำเสนอ |
|---|---|---|---|
| **Reliability** (เลือก) | rebuild ~47 นาที, final snapshot, 429 แทน 5xx, หยุด RDS (E16), ไฟล์เสีย (E18), restore RTO 875 s (E20) | — | ให้เพื่อนเห็นระบบ degrade อย่างมีการควบคุม ไม่ใช่ล่ม และกู้คืนได้จาก snapshot |
| **Performance Efficiency** (สำรอง พร้อมแล้ว) | ตาราง before–after 5 ขั้น, bottleneck จาก Logs Insights, cost model | — | วัดก่อนแก้, แสดงการเปลี่ยนแปลงที่ไม่ช่วย (esbuild ต่อ latency ปกติ) ตามจริง |

- **ทางเลือกที่พิจารณาสำหรับ Reliability:**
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
- reserved concurrency ของ `api` หรือ RDS Proxy เพื่อคุมจำนวน connection (วัดได้สูงสุด 20 หลัง deploy ซ้ำใน V6)
- ส่วน production ในข้อ 7
