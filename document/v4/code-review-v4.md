# Code review V4

Review code base ของ V3 (`HEAD` = `d6226f5`, branch `docs/xlsx-v3`) เทียบกับข้อกำหนด V4 พร้อมสิ่งที่แก้ไข เลขบรรทัดในช่อง **Finding** อ้างถึงไฟล์ของ V3 (`git show d6226f5:<path>`)

ระดับความรุนแรง:
- **High:** ผลผิด, ปัญหา security หรือทำให้ข้อกำหนดทำไม่ได้
- **Medium:** ปัญหาความน่าเชื่อถือหรือการดูแลรักษาที่กระทบผู้ใช้
- **Low:** คุณภาพโค้ด

> **หมายเหตุ (V5):** ไฟล์ `db/*.sql` ที่อ้างในเอกสารนี้ย้ายไปเป็น `db/migrations/0001–0005` แล้ว และ `db/local/apply-all.sh` เปลี่ยนเป็น `npm run db:migrate`

## 1. สรุป

| ส่วน | High | Medium | Low |
|---|---|---|---|
| Backend | 4 | 4 | 2 |
| Database | 4 | 3 | 1 |
| Frontend | 6 | 5 | 3 |
| Repository / build | 1 | 2 | 1 |

ผลหลัก:
- หน้าตรวจการจบใช้ข้อมูลทะเบียนแทน mock data
- ทุก route ส่วนตัวป้องกันด้วย Cognito JWT + ตรวจบทบาทและขอบเขต
- มีการนำเข้าข้อมูลทะเบียนแบบ idempotent และตรวจรายนักศึกษา
- audit log ครบและเป็น append-only
- deploy package ลดจาก 11 MB เหลือ 0.9 MB
- frontend เป็น design system เดียว ใช้ layout ร่วมกัน และไม่ใช้ `innerHTML` กับข้อมูลจาก API

## 2. Backend

| # | ระดับ | Finding | ทำไมสำคัญ | สิ่งที่แก้ | ตรวจด้วย |
|---|---|---|---|---|---|
| B1 | High | `backend/handlers.ts` มีแค่ 5 handler อ่านข้อมูลสาธารณะ แต่ README ระบุ route ส่วนตัว 4 route (`/graduation/status/me`, `PUT /curriculum/.../courses/...`, …) ที่ไม่มีอยู่จริง | FR4–FR8 ทำงานไม่ได้ และเอกสารทำให้ผู้ตรวจเข้าใจผิด | Lambda ใหม่ตัวเดียว `src/functions/api.ts` มี 19 route และ router ภายใน `src/lib/router.ts` | test router ใน `auth.test.ts`; role matrix แบบ manual |
| B2 | High | backend ไม่มีการให้สิทธิ์เลย ไม่มีส่วนไหนอ่าน JWT claims | ใครก็เรียกทุก function ได้ | `src/lib/auth.ts`: principal จาก `requestContext.authorizer.jwt.claims`, รับเฉพาะ ID token, เฉพาะอีเมลที่ยืนยันแล้ว, ชื่อ group ตรงทุกตัว, union ของ group; `requireRole` ทุก route ส่วนตัว; ขอบเขตข้อมูล (ของตนเอง / advisee / ทั้งหมด) | `auth.test.ts` (401/403 โดยไม่ใช้ DB); manual: อาจารย์ได้ 403 เมื่อดูคนที่ไม่ใช่ advisee |
| B3 | High | TLS ไป RDS ใช้ `rejectUnauthorized: false` (`postgresCourseProvider.ts:13`) | เปิดช่องให้ man-in-the-middle | `src/lib/db.ts` ตรวจกับ RDS CA bundle ที่อยู่ใน package (`certs/rds-global-bundle.pem`); `DB_SSL=disable` ใช้เฉพาะ Docker บนเครื่อง | รันบนเครื่อง; ตรวจตอน deploy ตามคู่มือ |
| B4 | High | ไม่มี logic ตรวจการจบเลย (หน้าเว็บใช้ mock data) | ไม่ผ่าน FR4/FR5 | engine แบบ pure `src/domain/graduationAudit.ts`: check 10 ชนิด, tree หมวดที่วิชาอยู่ได้หลายหมวด, หมวดเฉพาะแผนและ catch-all, การเรียนซ้ำ, เกรดรอผล, ผล 3 สถานะ, ตรวจภาคที่ขาด | นักศึกษาสังเคราะห์ 9 คน + กรณี cnc, เรียนซ้ำ, ข้อมูลเก่า ใน `graduationAudit.test.ts` |
| B5 | Medium | `Access-Control-Allow-Origin: *` (`handlers.ts:10`) | เมื่อมี route ส่วนตัว เว็บใดก็อ่าน response ด้วย token ของผู้ใช้ได้ | allow-list จาก `ALLOWED_ORIGINS`; `Vary: Origin`; CORS ของ API Gateway ตอน deploy | รันบนเครื่อง; คู่มือ deploy |
| B6 | Medium | ไม่จำกัดขนาด pool ต่อ Lambda environment; error handler ตอบ 500 ทุกกรณี | connection หมดเมื่อโหลดสูง; client แยกไม่ออกว่า "ลองใหม่ภายหลัง" หรือ "bug" | pool `max: 1` (env `DB_POOL_MAX`), `statement_timeout` 8 วินาที; `fromDatabaseError` แปลง unique/foreign-key/check violation เป็น 409/400 และ connection error/timeout เป็น 503 | หยุด DB → 503 พร้อมข้อความภาษาไทย |
| B7 | Medium | ไม่ตรวจ input ของ parameter | input ผิดไปถึง SQL แล้วกลายเป็น 500 | `requireString/Int/Number`, `optionalEmail`, ตรวจ UUID และรหัสวิชา; parse JSON body แล้วตอบ 400 เมื่อผิด | ส่ง request ผิดแบบ manual |
| B8 | Medium | ไม่มี log ของ request | ไม่มีหลักฐานเมื่อเกิด failure หรือทำ load test | log JSON 1 บรรทัดต่อ request (route, status, duration, role) | CloudWatch Logs |
| B9 | Low | comment ใน provider ใช้ชื่อโค้ดผิด; commit ไฟล์ `.js` ที่ compile แล้วไว้ข้าง `.ts` | สับสน และอาจ deploy JS เก่า | source อยู่ใน `src/`, ผล build อยู่ใน `dist/` (git-ignored); แก้ comment | `npm run build` |
| B10 | Low | ไม่มี test ไม่มี script typecheck | regression ไม่ถูกจับ | `npm run typecheck` (src + tests), `npm test` ด้วย `node:test` ผ่าน `tsx` (23 test) | `npm test` → ผ่าน 23 |

## 3. Database

| # | ระดับ | Finding | ทำไมสำคัญ | สิ่งที่แก้ | ตรวจด้วย |
|---|---|---|---|---|---|
| D1 | High | `students` ใช้ `user_id` เป็น key (`schema_v3.sql:72`) | เก็บข้อมูลทะเบียนก่อนนักศึกษา login ไม่ได้ และไม่มีที่เก็บสถานภาพ/หนี้/GPAX | `students` ใหม่ใช้ `student_code` เป็น key พร้อม field จากสำนักทะเบียน; ตาราง V3 เก็บไว้เป็น `students_v3_legacy` | รัน migration 2 ครั้ง (idempotent) |
| D2 | High | ไม่มีตารางสำหรับกฎการจบ ข้อมูลการเรียน หรือ batch การนำเข้า | ทำ FR4–FR6 ไม่ได้ | `grad_requirement_categories` (tree, rule JSONB), `grad_requirement_courses` (วิชาอยู่ได้หลายหมวด), `student_course_records` (เรียนซ้ำแยกตามภาค), `registrar_import_batches` (SHA-256, สถานะ, error) | seed + test การนำเข้า |
| D3 | High | `TU107` อยู่ในแผนการเรียนแต่ไม่เคยถูก insert; `import_workbook_edit.py` แยกวิชาบังคับก่อนด้วยคำว่า "หรือ" เท่านั้น (`:166`) ทำให้ "และ" กลายเป็น OR | แสดงวิชาบังคับก่อนผิด (เช่น CNC303 ต้องผ่าน CNC301 **และ** CNC235) | เพิ่ม TU107; parser สร้างกลุ่ม AND (`choice_group`), ใช้ "ไม่ต่ำกว่า C" กับทั้งสาย, คงความหมาย "เคยศึกษา หรือ ศึกษาพร้อมกับ"; สร้าง seed ใหม่ | dialog รายวิชาแสดง "CNC301 ≥ C **และ** CNC235 ≥ C" |
| D4 | High | `curriculum_edit_log` ถูก update หรือ delete ได้ ไม่มีอีเมล/บทบาทของผู้แก้ และไม่มีอะไรเขียนลงไป | ประวัติ FR8 ไม่ครบและเชื่อถือไม่ได้ | trigger `audit_curriculum_change()` บน 7 ตาราง (ผู้แก้จาก `app.actor_*`, source api/db, สรุป, ข้าม update ที่ไม่เปลี่ยนค่า); `forbid_audit_mutation()` กัน UPDATE/DELETE/TRUNCATE; ตัด FK ไป users | แก้ผ่าน API → มีแถวพร้อมอีเมล; แก้ใน DBeaver → แถวมี source `db`; UPDATE บน log → error |
| D5 | Medium | `users.role` เป็น free text ไม่มี CHECK (DoD ของ issue #52); ไม่มีบทบาท `staff` | พิมพ์ผิดแล้วได้บทบาทใหม่แบบเงียบ ๆ; ไม่มี staff | CHECK 4 บทบาท, unique `lower(email)`, `last_login_at` | Migration |
| D6 | Medium | ไม่มีคอลัมน์ `version` | ผู้ดูแลหลักสูตร 2 คนเขียนทับกันโดยไม่รู้ตัว | `version` บน courses, curriculum_courses, categories; API ตอบ 409 `version_conflict` | บันทึกข้อมูลเก่าใน UI → ข้อความ 409 |
| D7 | Medium | timestamp เป็น `TIMESTAMP` ไม่มี time zone (`changed_at`, `created_at`) | ประวัติแสดงเวลาคลาด 7 ชั่วโมงในไทย (พบระหว่างทดสอบ V4) | แปลงเป็น `TIMESTAMPTZ` (`AT TIME ZONE 'UTC'`) ใน migration | เวลาในประวัติตรงกับเวลาท้องถิ่น |
| D8 | Low | ไม่มี index บนคอลัมน์ FK ที่ query ใหม่ใช้ | join ช้าลงเมื่อข้อมูลโต | index บนคอลัมน์ curriculum/category/course/advisor | `EXPLAIN` บนข้อมูลในเครื่อง |

## 4. Frontend

| # | ระดับ | Finding | ทำไมสำคัญ | สิ่งที่แก้ | ตรวจด้วย |
|---|---|---|---|---|---|
| F1 | High | `graduation-status.html:130` ใช้ `mockStudents`; `graduation-requirements.html` เรียก route ที่ไม่มีอยู่ | ทดสอบ TC1/TC2 ไม่ได้ | ทั้งสองหน้าเรียก API จริงและใช้ `gradAudit.js` ร่วมกัน | เบราว์เซอร์, นักศึกษาทั้ง 9 คน |
| F2 | High | `graduation-status.html:186` สร้าง HTML จากข้อมูลด้วย `innerHTML` | stored XSS เมื่อชื่อจริงมาจากสำนักทะเบียน | แสดงข้อมูลจาก API ด้วย `textContent` ทั้งหมด (`ui.js` `h()`); ลิงก์ใน FAQ จำกัดเฉพาะหน้าในเว็บ | ค้นโค้ด: ไม่มี `innerHTML` กับข้อมูลจาก API |
| F3 | High | เว็บเสิร์ฟผ่าน HTTP (S3 website endpoint) | Cognito PKCE (`crypto.subtle`) ใช้บน HTTP ไม่ได้ และ token วิ่งเป็น clear text | deploy ผ่าน S3 REST endpoint บน HTTPS (ADR-1); `auth.js` ไม่เริ่ม login นอก secure context | คู่มือ deploy |
| F4 | High | `auth.js:18-21` หาบทบาทเดียวด้วย substring (`includes('student')`) ของ `custom:role` หรือ group แรก; ไม่มี `staff` | ผู้ใช้หลาย group ได้บทบาทผิด; "not-student" ถูกนับเป็น student | ชื่อ group ตรงทุกตัว, เก็บทุก group (`getRoles()` คืน set), เพิ่ม `staff`, ล้าง token ที่หมดอายุ, decode claim เป็น UTF-8 | `auth.test.ts` (ฝั่ง backend); dev sign-in ด้วย coordinator หลาย group |
| F5 | High | placeholder ใน `auth-config.js` และ `API_BASE` hard-code ในหลายหน้า | deploy แต่ละครั้งต้องแก้หลายไฟล์ | `config.js` ไฟล์เดียว; localhost ใช้ API บนเครื่องและ dev sign-in อัตโนมัติ | บนเครื่อง + คู่มือ deploy |
| F6 | High | หน้า Q&A (FR2) ถูกลบไปตั้งแต่ V1 | ขาดข้อกำหนด | `qa.html`: ค้น FAQ, วิชาที่เกี่ยวข้อง, ฟอร์มส่งคำถาม | เบราว์เซอร์ |
| F7 | Medium | ตารางวิชาเลือกอ่านชื่อ field ผิด (`courses.html:359` `el.elective_group`) | คอลัมน์กลุ่มเป็น "-" ตลอด | ใช้ field `group` และ `course` จาก `/electives` | เบราว์เซอร์: 54 แถวพร้อมชื่อกลุ่ม |
| F8 | Medium | ตัวเลือกแผนใน `curriculum-edit.html` hard-code (ค่าเริ่มต้น `ทั่วไป`) และไม่ตรงกับแผนใน DB | แก้ไขลงแผนที่ไม่มีอยู่ | แผนมาจาก `/curricula`; เลือกได้ทั้ง 3 หลักสูตร; เพิ่ม/แก้/ลบพร้อม version และจัดการ 409; แผงประวัติ | เบราว์เซอร์: แก้, ชน, ลบ |
| F9 | Medium | header และ sidebar ถูกคัดลอกใน 7 หน้า เริ่มไม่ตรงกันแล้ว; ปุ่ม hamburger เป็น `<i>` | เมนูไม่สม่ำเสมอ ใช้ keyboard ไม่ได้ | `layout.js` สร้าง header, sidebar (button, จัดการ focus, Escape) และ footer; เมนูตามบทบาท | เบราว์เซอร์ที่ 375 px และ desktop |
| F10 | Medium | ไม่มี timeout, retry หรือพฤติกรรมเมื่อ offline | call ช้าครั้งเดียวทำหน้าค้าง; ระบบล่ม = หน้าว่าง | `api.js`: timeout, retry พร้อม backoff สำหรับ GET, สำเนาล่าสุดสำหรับข้อมูลสาธารณะพร้อมแถบแจ้งข้อมูลเก่า, ข้อความไทยตามสถานะ | หยุด DB → แสดงแถบ |
| F11 | Medium | แถววิชาคลิกได้ด้วยเมาส์เท่านั้น | ผู้ใช้ keyboard เปิดรายละเอียดไม่ได้ | ช่องรหัสวิชาเป็น `<button>`; modal พร้อม focus trap | ทดสอบด้วย keyboard |
| F12 | Low | `<style>` แยกรายหน้า, สีแบบ Bootstrap, 11 breakpoint, letter-spacing บนข้อความไทย | หน้าตาไม่สม่ำเสมอ; วรรณยุกต์ไทยแยก | `style.css` ไฟล์เดียว: palette เดิมเป็น token, Prompt + Sarabun, rem scale, 3 breakpoint, ไม่มี letter-spacing บนข้อความไทย | ตรวจด้วยตา |
| F13 | Low | HTML ถูก minify เป็นบรรทัดเดียว, URL Google Fonts เสีย | review ยาก | จัดรูปแบบหน้าใหม่ | — |
| F14 | Low | `replaceChildren(null)` แสดงคำว่า "null" ใน dialog รายวิชา (พบระหว่างทดสอบ V4) | เห็นข้อผิดพลาดบนหน้าจอ | กรองส่วนที่ไม่มีค่าออกก่อนใส่ | เบราว์เซอร์ |

## 5. Repository และ build

| # | ระดับ | Finding | สิ่งที่แก้ |
|---|---|---|---|
| R1 | High | `lambda.zip` 11 MB มี `typescript` และ `tsc.exe` อยู่ด้วย | `npm run package`: เฉพาะ `dist/` ที่ compile แล้ว + production dependencies → **0.9 MB** (baseline ของ V6) |
| R2 | Medium | `main` ในเครื่องตามหลัง `origin/main` 9 commit (PR V3 #63–#66) | rebase หรือแตก branch จาก `origin/main` ก่อนเปิด PR ของ V4 (ด้านล่าง) |
| R3 | Medium | ไม่มี environment บนเครื่อง ทุก test ใช้เครดิต AWS | `docker-compose.yml`, `db/local/apply-all.sh`, `backend/dev/server.ts` |
| R4 | Low | `install.cmd` (ตัวติดตั้ง Claude Code) อยู่ใน working tree | เพิ่มใน `.gitignore`; ห้าม commit |

## 6. สรุปการตรวจ

- `npm run typecheck` ผ่าน, `npm test` ผ่าน 23/23
- End-to-end บนเครื่อง (Docker + dev server) ทุกบทบาท:
  - นำเข้าแบบ applied / partial / failed / duplicate
  - ผลตรวจที่คาดไว้ของนักศึกษาสังเคราะห์ทั้ง 9 คน
  - ขอบเขตอาจารย์ที่ปรึกษาและ 403; นักศึกษาที่ไม่มีข้อมูลได้ 404
  - ค้นและส่งคำถาม Q&A; endpoint เงื่อนไขการจบ
  - แก้หลักสูตร, ชน 409, ลบ, ประวัติจาก source API และ DB
  - หยุด DB → 503 และแถบข้อมูลเก่า
- ทุกหน้าโหลดได้โดยไม่มี JavaScript error และไม่มี horizontal scroll ที่ 375 px
- ยังไม่ได้ตรวจบน AWS: Cognito Hosted UI, JWT authorizer, network ของ Lambda ใน VPC, alarm ซึ่งคือ #67/#88/#89/#90 และตรวจตาม `document/deploy/deploy-learner-lab.md`

## 7. Branch และ commit ที่แนะนำ

งานยังไม่ได้ commit อยู่บน `docs/xlsx-v3` แนะนำให้แยกดังนี้ (แต่ละอันเป็น PR เข้า `main` หลังอัปเดต `main` ในเครื่องจาก `origin/main`):

| Branch | เนื้อหา | Issues |
|---|---|---|
| `feature/v4-database` | `db/migration_v4.sql`, `seed_v4_*.sql`, `seed_curricula.sql`, `import_workbook_edit.py`, `db/sample-registrar/`, `db/local/`, `docker-compose.yml` | #73 … #77 |
| `feature/v4-backend` | `backend/` (ลบ `.ts/.js` เก่าที่ root, ย้าย cert, `src/`, `test/`, `dev/`, `scripts/`, ไฟล์ package) | #78 … #87, #102 |
| `feature/v4-frontend` | `frontend/` | #91 … #101 |
| `docs/v4` | `document/context/context.md`, `document/v4/`, `document/er/`, `document/deploy/`, `document/plan/`, `document/v5`–`v7`, README, `.gitignore` | #71, #72, #107 … #109 |

ห้าม commit: `install.cmd`, `backend/lambda.zip`, `backend/dist/`, `db/__pycache__/`
