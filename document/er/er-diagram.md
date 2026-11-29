# ER diagram V1–V7

ไฟล์ต้นฉบับ: [`er-diagram-v1-v7.mmd`](er-diagram-v1-v7.mmd) (Mermaid `erDiagram` แสดงผลได้บน GitHub และ Mermaid Live Editor) comment ของแต่ละคอลัมน์บอกเวอร์ชันที่เพิ่มหรือเปลี่ยนคอลัมน์นั้น

| เวอร์ชัน | การเปลี่ยนแปลงของฐานข้อมูล | ไฟล์ migration |
|---|---|---|
| V1 | ไม่มีฐานข้อมูล (หน้า static) | — |
| V2 | ข้อมูลหลักสูตร: `curricula`, `courses`, `course_prerequisites`, `curriculum_courses`, `curriculum_elective_courses` | `db/migrations/0001_schema_v3.sql`, `0002_seed_curricula.sql` |
| V3 | `users`, `curriculum_edit_log`, `students` รุ่นแรก (key เป็น `user_id`) | `0001_schema_v3.sql` |
| V4 | ข้อมูลทะเบียน, เกณฑ์จบ, Q&A, audit trigger, optimistic locking | `0003_migration_v4.sql`, `0004_seed_v4_requirements.sql`, `0005_seed_v4_faq.sql` |
| V5 | `schema_migrations` (ประวัติ migration ของ runner และ Lambda `db-admin`) | สร้างโดย runner (`backend/src/lib/migrate.ts`) |
| V6 | ไม่มีตารางใหม่ ใช้ cache ใน Lambda แทน `graduation_results` (เลื่อนไปเป็น future work) | — |
| V7 | `usage_events` (FR9), role `app_api` (least privilege) | `0006_usage_events.sql`, `0007_app_api_role.sql` |

## Entities

**หลักสูตร (V2)**
- `curricula`: หลักสูตรหนึ่งฉบับ (`applied-cs`, `cis-cs` ปี 2566 และ `cnc` ปี 2568)
- `courses`: คลังรายวิชาที่ใช้ร่วมกัน
- `curriculum_courses`: วางวิชาลงแผนตามปีและภาค แถวที่มี `choice_slot` เดียวกันในภาคเดียวกันคือวิชาให้เลือก 1 วิชา
- `course_prerequisites`: วิชาบังคับก่อน
  - ตัวเลือกที่มี `choice_group` เดียวกันเป็น "หรือ" และแต่ละกลุ่มรวมกันแบบ "และ"
  - `requirement_type` เป็น *taken*, *concurrent_ok* หรือ *passed* (ใช้คู่กับ `min_grade`)
- `curriculum_elective_courses`: กลุ่มวิชาโทและวิชาเลือก

**ผู้ใช้และ audit (V3 → V4)**
- **`users`:** บันทึกผู้ที่เคย login (Cognito `sub`, อีเมล, บทบาท) การให้สิทธิ์ไม่ได้ใช้ตารางนี้ แต่ใช้ group ใน token
- **`curriculum_edit_log`:**
  - เขียนโดย trigger ของ 7 ตารางหลักสูตรและเกณฑ์จบเท่านั้น
  - เก็บแถวเก่าและใหม่ อีเมลและบทบาทของผู้แก้ (API ตั้งใน transaction) และ `source` (`api` หรือ `db` เมื่อแก้ตรงใน DB)
  - trigger ห้าม UPDATE, DELETE, TRUNCATE ทำให้เป็น append-only
  - V7 เพิ่มชั้นสิทธิ์: role `app_api` ไม่มีสิทธิ์ UPDATE หรือ DELETE ตารางนี้

**ข้อมูลทะเบียน (V4)**
- **`registrar_import_batches`:** แต่ละครั้งที่อัปโหลดคือ 1 แถว (SHA-256 กัน import ซ้ำ, ภาคที่เป็นข้อมูล, สถานะ, error รายแถว)
- **`students`:**
  - เก็บ snapshot ล่าสุดของนักศึกษาแต่ละคน
  - key เป็น `student_code` จึงมีข้อมูลได้แม้นักศึกษายังไม่เคย login
  - มีอีเมลและอีเมลอาจารย์ที่ปรึกษา (ใช้ระบุตัวตนและขอบเขต), สถานภาพ, สถานะหนี้, GPAX, จำนวนภาคปกติ
- **`student_course_records`:**
  - เก็บทุกการลงเรียน key รวมปีและภาค การเรียนซ้ำจึงเป็นคนละแถว
  - `course_code` ตั้งใจไม่ทำเป็น foreign key เพราะสำนักทะเบียนอาจส่งรหัสวิชาที่ไม่มีในคลัง

**เกณฑ์จบ (V4)**
- `grad_requirement_categories`: tree ต่อหลักสูตร (`1`, `1.1`, … `2.1.3.2`, `4.4`) มี
  - `min_credits`
  - `plan` (ใช้กับแผนนั้นเท่านั้น)
  - `is_optional` (วิชาโท)
  - `is_catch_all` (เลือกเสรี)
  - `rule` (JSONB สำหรับเกรดขั้นต่ำและค่าเฉลี่ยขั้นต่ำ)
- `grad_requirement_courses`: จับคู่วิชากับหมวด **วิชาหนึ่งอยู่ได้หลายหมวด** หมวด 2.1 จึงต้องการ 48 หน่วยกิต ทั้งที่หมวดย่อยรวมกันได้ 54

**Q&A (V4)**
- `faq_entries`: คำตอบที่ curate ไว้ พร้อม keyword และลิงก์ไปหน้าที่มีรายละเอียด
- `questions`: คำถามที่ยังไม่มีคำตอบ (workflow การตอบเป็น future work)

**V5–V7**
- **`schema_migrations`:**
  - บันทึกไฟล์ migration ที่รันแล้วพร้อม checksum
  - `baseline = true` คือฐานข้อมูลที่สร้างด้วยมือก่อน V5 แล้วบันทึกย้อนหลัง
- **`usage_events`:**
  - บันทึกการใช้งานแบบ**ไม่มีตัวตน** (ประเภท, บทบาท, หลักสูตร, คำค้นที่ normalise แล้ว, ผล)
  - ไม่มีอีเมล รหัสนักศึกษา หรือ IP
  - ลบเมื่อเก่ากว่า 180 วัน
- **Role `app_api`:**
  - ไม่ใช่ตาราง แต่เป็น database role ที่ Lambda `api` ใช้เชื่อมต่อ
  - อ่านและเขียนข้อมูลได้ ไม่มี DDL
  - audit log เขียนเพิ่มได้อย่างเดียว แก้ `schema_migrations` ไม่ได้

## การตัดสินใจที่สะท้อนใน model

- **snapshot ต่อคน:** แทนที่ทั้งชุดเมื่อ import การตรวจจบจึงไม่ปนข้อมูลจาก 2 ไฟล์
- **อีเมลเป็นตัวเชื่อม** Cognito กับข้อมูลทะเบียน (ADR V4-9) ไม่ต้องดูแลตาราง mapping
- **เกณฑ์เป็นข้อมูล ไม่ใช่โค้ด:** เปลี่ยนเกณฑ์ไม่ต้อง deploy ใหม่ engine รู้จักแค่ชนิดของกฎ
- **audit ด้วย trigger:** endpoint ใหม่หรือการแก้ใน DB ข้ามประวัติไม่ได้
- **สถิติไม่เชื่อมกับตัวตน:** `usage_events` ไม่มี foreign key ไปยัง `users` หรือ `students` โดยตั้งใจ
