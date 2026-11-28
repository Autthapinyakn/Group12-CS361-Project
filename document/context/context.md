# Context โครงการ — CS361 กลุ่ม 12

สรุปหน้าเดียวสำหรับคนหรือเครื่องมือ AI ที่จะมาทำงานต่อใน repository นี้ เอกสารต้นฉบับในโฟลเดอร์นี้เป็นข้อมูลหลัก หน้านี้สรุปและบันทึกการตัดสินใจที่ผ่านมา

**อัปเดตล่าสุด:** 29 พ.ย. 2569

**สถานะ:**
- V4 merge เข้า `main` แล้ว และ deploy อยู่บน Learner Lab (สร้างด้วยมือ)
- ช่วงนี้เป็นสปรินต์สุดท้าย ต้องทำ V5, V6, V7 ให้เสร็จ และส่ง Final Report ภายใน **3 ธ.ค. 2569 23:59 น.**
- นำเสนอ Final Presentation วันที่ **4 ธ.ค. 2569 09:00–12:00 น.**

## 1. โครงการ

- **รายวิชา:** CS361 Cloud-based Software Architecting มหาวิทยาลัยธรรมศาสตร์ ภาค 1/2569
- **ระบบ:** ระบบข้อมูลหลักสูตรและตรวจสอบการสำเร็จการศึกษา (Curriculum Information & Graduation Verification System) ของสาขาวิทยาการคอมพิวเตอร์
- **ทีม:** กลุ่ม 12 ผู้พัฒนา 1 คน
- **กติกา:** โค้ดที่ส่งในแต่ละเวอร์ชันต้องไม่เกินขอบเขตของเวอร์ชันนั้น

เอกสารต้นฉบับ:

| ไฟล์ | เนื้อหา |
|---|---|
| `รายละเอียดโปรเจ็ครายวิชา CS361 (Overview).pdf` | กติกาโครงการ กำหนดส่งแต่ละเวอร์ชัน เกณฑ์คะแนน นโยบายการใช้ AI |
| `รายละเอียดโปรเจ็ครายวิชา CS361 (Group12 Specific).pdf` | โจทย์ของกลุ่ม 12: บทบาทผู้ใช้, FR1–FR9, requirement รายเวอร์ชัน, TC1/TC2 |
| `หลักสูตรปี 2566.pdf` | มคอ.2 หลักสูตร วท.บ. วิทยาการคอมพิวเตอร์ (ปรับปรุง 2566): โครงสร้าง รายวิชาแต่ละหมวด เกณฑ์จบ |
| `CS361_V7_Final_Submission_Dec3.docx.pdf` | ข้อกำหนด Final Report V7 (คะแนนเก็บ 25%) ส่ง 3 ธ.ค. |
| `CS361_Final_Presentation_Activity_Dec4.docx.pdf` | กิจกรรม Final Presentation "Well-Architected Evidence Hunt" (คะแนนสอบ 20%) 4 ธ.ค. |

สรุปเต็มของสองไฟล์ล่าสุดและรายการหลักฐานที่ต้องมีอยู่ใน `document/final/final-requirements.md`

## 2. ผู้ใช้และบทบาท

| บทบาท | Cognito group | ทำอะไรได้ |
|---|---|---|
| ผู้ใช้ทั่วไป (guest) | ไม่มี | ดูและค้นหาหลักสูตร แผนการเรียน รายวิชา วิชาบังคับก่อน เงื่อนไขการจบ และถามคำถาม |
| นักศึกษา | `student` | ตรวจสอบสถานะการจบของตนเองจากข้อมูลสำนักทะเบียน |
| อาจารย์ | `instructor` | ตรวจสอบนักศึกษาในที่ปรึกษาของตน |
| เจ้าหน้าที่ | `staff` | ตรวจสอบนักศึกษาทุกคน นำเข้าข้อมูลทะเบียน ดูสถิติการใช้งาน |
| ผู้ดูแลหลักสูตร | `coordinator` | เพิ่มและแก้ไขข้อมูลหลักสูตร ดูประวัติการแก้ไข ดูสถิติการใช้งาน |

ผู้ใช้หนึ่งคนอยู่ได้หลาย group สิทธิ์ที่ได้คือผลรวมของทุก group

## 3. Functional requirements

| ID | Requirement | เวอร์ชัน |
|---|---|---|
| FR1 | ผู้ใช้ทั่วไปดูและค้นหาหลักสูตร แผนการเรียน รายวิชา วิชาบังคับก่อน และเงื่อนไขการจบ | V2, V4 |
| FR2 | ผู้ใช้ทั่วไปถามคำถามเกี่ยวกับหลักสูตร และได้คำตอบหรือข้อมูลที่เกี่ยวข้อง (ไม่บังคับใช้ LLM) | V4 |
| FR3 | เข้าสู่ระบบ และควบคุมสิทธิ์ตามบทบาท | V3, V4 |
| FR4 | นักศึกษาตรวจสอบสถานะการจบจากข้อมูลทะเบียนจริง | V4 |
| FR5 | อาจารย์และเจ้าหน้าที่ตรวจสอบนักศึกษาที่ตนรับผิดชอบ | V4 |
| FR6 | รับ นำเข้า และแลกเปลี่ยนข้อมูลกับสำนักทะเบียน (วิธีการเป็นการตัดสินใจเชิงออกแบบ) | V4 |
| FR7 | ผู้ดูแลหลักสูตรเพิ่มและแก้ไขข้อมูลหลักสูตร | V3, V4 |
| FR8 | ประวัติการแก้ไข: ใครแก้อะไร เมื่อไร | V4 |
| FR9 | สถิติการใช้งานสำหรับผู้ดูแลระบบ | V7 |

## 4. เวอร์ชันและกำหนดส่ง

| เวอร์ชัน | ธีม | กำหนดเดิม | สถานะ (29 พ.ย. 2569) |
|---|---|---|---|
| V1 | Information Service (static) | 30 ส.ค. | เสร็จ |
| V2 | Dynamic Data (DB, ค้นหา) | 6 ต.ค. | เสร็จ |
| V3 | Secure Transaction / Workflow | 19 ต.ค. | เสร็จ |
| V4 | Scale & Availability + ตรวจจบจากข้อมูลทะเบียน | 2 พ.ย. | เสร็จ: PR #110 backend, #111 database, #112 frontend · issue #67–#109 ปิดครบ |
| V5 | Automation / Infrastructure as Code | 9 พ.ย. | **ยังไม่ได้ส่ง** ต้องรวมใน Final |
| V6 | Performance & Cost | 16 พ.ย. | **ยังไม่ได้ส่ง** ต้องรวมใน Final |
| V7 | Integrated System | 3 ธ.ค. (report) / 4 ธ.ค. (นำเสนอ) | กำลังทำ |

แผนงานสปรินต์สุดท้ายและ issue อยู่ใน `document/plan/issues-v4-v7.md` และ milestone V5–V7 บน GitHub

## 5. ข้อจำกัด

- **AWS Academy Learner Lab:**
  - ใช้ region us-east-1
  - ใช้ได้เฉพาะ `LabRole` ที่สร้างไว้แล้ว สร้าง IAM role หรือ user เองไม่ได้ เลยใช้ CDK bootstrap ไม่ได้ และห้ามใช้ feature ของ SAM ที่สร้าง role ให้อัตโนมัติ
  - เครดิต $50 ถ้าหมดบัญชีจะถูกล้าง
  - session ละ 4 ชั่วโมง credentials หมดอายุพร้อม session
  - RDS ยังคิดเงินต่อแม้กด End Lab
- **ใช้ไม่ได้หรือไม่คุ้ม:**
  - CloudFront, RDS Multi-AZ
  - EventBridge Scheduler (ใช้ EventBridge rule แทน)
  - Cognito SMS/MFA
  - NAT gateway (แพงเกินไป)
- **ข้อมูล:** ไม่มีข้อมูลหรือ API จริงของสำนักทะเบียน อนุญาตให้ใช้ข้อมูลสังเคราะห์ในการทดสอบ
- **กติกาหลักฐาน:** ห้ามสร้าง ปลอม หรือให้ AI แต่งผลทดสอบ metrics logs หรือ feedback ที่ไม่ได้เกิดจริง ถือเป็นการทุจริต (ได้ F)
- **ภาษา:**
  - เอกสารใน `document/` และ README เป็นภาษาไทย (ศัพท์เทคนิคคงเป็นอังกฤษ)
  - comment ในโค้ดเป็นภาษาอังกฤษ
  - UI เป็นภาษาไทย
  - ชื่อ issue ใช้รูปแบบ `[V5][Infra] ...`

## 6. เกณฑ์การจบ (จาก มคอ.2 2566)

ใช้กับวิชาเอก `applied-cs` (คอมพิวเตอร์ประยุกต์) และ `cis-cs` (คอมพิวเตอร์และวิทยาการสารสนเทศ) ส่วน `cnc` (หลักสูตร 2568) ไม่อยู่ในเอกสารนี้ จึงยังไม่มีเกณฑ์ในระบบ

- หน่วยกิตรวมอย่างน้อย **123** และผ่านครบทุกหมวด
- GPAX อย่างน้อย **2.00**
- ศึกษาไม่เกิน **16 ภาคการศึกษาปกติ**
- ไม่มีหนี้ค้างชำระ และสถานภาพนักศึกษาปกติ
- ได้ C ขึ้นไปใน CS101, CS102, CS111
- ค่าเฉลี่ยของ CS100, CS101, CS102, CS111, CS232, CS240, CS251, CS261 อย่างน้อย 2.00

แต่ละหมวด (1 ศึกษาทั่วไป 30, 2 วิชาเฉพาะ 87, 3 เลือกเสรี 6, 4.x วิชาโทไม่บังคับ) ตรวจแยกกัน วิชาหนึ่งนับได้หลายหมวด จึงทำให้หมวด 2.1 ต้องการ 48 หน่วยกิต ทั้งที่หมวดย่อยรวมกันได้ 54

## 7. สถาปัตยกรรม

### V4 (ปัจจุบัน ระบบสร้างด้วยมือ)

1. **Frontend:** S3 REST endpoint แบบ HTTPS เพราะไม่มี CloudFront และ Cognito callback กับ PKCE ต้องใช้ HTTPS
2. **Auth:** Cognito Hosted UI + PKCE เบราว์เซอร์ส่ง ID token
3. **API:** API Gateway HTTP API มี JWT authorizer และ throttling ส่วนการตรวจ group ทำใน Lambda
4. **Lambda:** ตัวเดียว (Node.js 22/TypeScript) มี router ภายใน อยู่ใน VPC และใช้ `pg` pool ขนาด 1
5. **RDS PostgreSQL:** single-AZ มี backup/PITR แต่ endpoint เป็น public โดย security group จำกัดเฉพาะ Lambda กับ IP ผู้พัฒนา
6. **ข้อมูลทะเบียน:** เจ้าหน้าที่อัปโหลด CSV ทั้งชุด import เป็น idempotent ด้วย SHA-256 ข้อมูลผิดจะไม่ทับ snapshot เดิม
7. **ตรวจจบ:** อ่านจาก snapshot ล่าสุดเท่านั้น ผลมี 3 สถานะ (`ELIGIBLE`, `NOT_ELIGIBLE`, `INCOMPLETE_DATA`)
8. **Q&A:** ไม่ใช้ LLM ใช้ FAQ จับคำสำคัญร่วมกับการค้นรายวิชา
9. **Audit:** trigger ใน PostgreSQL เขียน log แบบ append-only และใช้ optimistic locking (HTTP 409)
10. **Identity:** เชื่อมผู้ใช้กับข้อมูลด้วยอีเมลที่ยืนยันแล้ว

### V5–V7 (เป้าหมายสปรินต์สุดท้าย)

- **V5:**
  - IaC ด้วย AWS SAM 2 stack คือ `g12-data` (RDS private + Secrets Manager) และ `g12-app` (S3, Cognito, Lambda, HTTP API, alarms)
  - Lambda `db-admin` รัน migration แบบมีเลขลำดับ
  - `deploy.sh` และ `teardown.sh` รันจาก CloudShell
  - CI บน GitHub Actions
- **V6:**
  - วัด critical path ด้วย k6 + CloudWatch
  - ปรับปรุงด้วย esbuild bundle, cache ใน Lambda + Cache-Control และ memory sweep
  - รายงานผล before–after พร้อม cost
- **V7:**
  - FR9 สถิติการใช้งาน (`usage_events`, `/stats/summary`, `stats.html`)
  - EventBridge rule ลบข้อมูลเก่า
  - DB role แบบ least privilege
  - failure test และ restore drill
  - Well-Architected review

รายละเอียดอยู่ใน `document/v5/`, `document/v6/`, `document/v7/`

## 8. Repository map

| Path | เนื้อหา |
|---|---|
| `frontend/` | HTML + ES modules + `style.css` (UI ภาษาไทย) |
| `backend/` | Lambda TypeScript: router, providers, graduation engine, tests, local dev server |
| `db/` | SQL schema/seed, migrations, sample registrar CSV และ script สร้างข้อมูล |
| `infra/` | AWS SAM templates (V5) |
| `scripts/` | deploy, teardown, seed users, e2e, cold start (V5–V6) |
| `perf/` | k6 load test (V6) |
| `evidence/` | log และผลรันจริงที่อ้างใน Evidence Index |
| `document/context/` | ไฟล์นี้และ PDF ต้นฉบับ |
| `document/final/` | สรุปข้อกำหนด final, Evidence Index, โครงรายงาน |
| `document/plan/issues-v4-v7.md` | issue V4–V7 ทั้งหมดพร้อม Definition of Done |
| `document/v2/` – `document/v7/` | architecture, ADR, diagram รายเวอร์ชัน |
| `document/er/` | ER diagram V1–V7 |
| `document/deploy/` | คู่มือ deploy บน Learner Lab และคู่มือทดสอบบนเครื่อง |

## 9. ข้อตกลงการทำงาน

- **Issue:** ชื่อรูปแบบ `[V5][Infra] <งาน>` เนื้อหามีรายละเอียด issue ที่เกี่ยวข้อง และ Definition of Done
- **GitHub:**
  - repo `Autthapinyakn/Group12-CS361-Project`
  - มี milestone ทุกเวอร์ชัน และ project "@CS361 Project" ที่เพิ่ม issue ให้อัตโนมัติ
  - label ความสำคัญ `1`–`5`: 5 คืองานพื้นฐานที่งานอื่นรอ
  - issue ปิดเมื่องาน push แล้วเท่านั้น
- **Git workflow:** issue → branch → PR → review → merge ห้ามให้ `main` build ไม่ผ่าน
- **การใช้ AI:** ใช้ได้ แต่ผู้พัฒนาต้องเข้าใจและอธิบายทุกการเปลี่ยนแปลงได้ ระบุใน AI Usage Declaration ของรายงาน
- **หลักฐาน:** ทุกไฟล์ใน `evidence/` ต้องมาจากการรันจริง ห้ามใส่ credential, token, secret หรือข้อมูลส่วนบุคคล
