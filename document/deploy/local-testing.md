# ทดสอบบนเครื่อง (ไม่ใช้เครดิต AWS)

ระบบทั้งหมดรันบน PC ได้ ประกอบด้วย:
- PostgreSQL ใน Docker
- Node.js server ขนาดเล็กที่เสิร์ฟ frontend และส่ง `/api/*` ไปที่ Lambda handler ตัวจริง

ใช้สำหรับ:
- การพัฒนา
- ทดสอบสิทธิ์ตามบทบาท
- ทางสำรองสำหรับทดสอบกับผู้ใช้ เมื่อ Learner Lab ใช้ไม่ได้

```
Browser http://localhost:3001 ──> backend/dev/server.ts ──┬─> ไฟล์ใน frontend/
                                                          └─> /api/* → functions/api.handler ──> Postgres (Docker :5432)
```

## 1. สิ่งที่ต้องมี

- Docker Desktop (เปิดไว้)
- Node.js 20 หรือ 22 และ npm
- Git Bash (Windows) หรือ shell แบบ POSIX

## 2. เปิดฐานข้อมูลและสร้าง schema

จาก root ของ repo:

```bash
docker compose up -d db
cd backend
npm ci
npm run db:migrate          # รัน db/migrations/0001… ตามลำดับ และบันทึกใน schema_migrations
npx tsx scripts/db-admin.ts seed-sample   # (ไม่บังคับ) import ข้อมูลทะเบียนตัวอย่าง 9 คน
```

- `db:migrate` ใช้โค้ดเดียวกับ Lambda `db-admin` บน AWS ฐานข้อมูลบนเครื่องจึงถูกสร้างแบบเดียวกับบน cloud
- รันซ้ำได้ ไฟล์ที่รันแล้วจะถูกข้าม
- ถ้ามีคนแก้ไฟล์ migration ที่รันแล้ว คำสั่งจะหยุดพร้อมแจ้ง error

**ฐานข้อมูลเดิมที่สร้างด้วย `apply-all.sh` (ก่อน V5)** ให้รันครั้งเดียว:

```bash
npx tsx scripts/db-admin.ts baseline 5   # บันทึกว่า 0001–0005 รันแล้ว โดยไม่รันซ้ำ
npm run db:status
```

**การเชื่อมต่อด้วย DBeaver:** host `localhost`, port `5432`, database/user `cs361`, password `cs361-local-only`, ปิด SSL

เริ่มใหม่ทั้งหมด (ลบข้อมูลบนเครื่อง): `docker compose down -v`

## 3. ตรวจ backend และเปิด dev server

```bash
cd backend
npm run typecheck
npm test
npm run dev
```

เปิด http://localhost:3001/index.html

## 4. Login บนเครื่อง

**หน้า `login.html` บน localhost**
- แสดงตารางผู้ใช้ตัวอย่างแทนปุ่ม Cognito
- เลือกแล้วจะได้ token แบบ**ไม่มีลายเซ็น** ที่มีอีเมลและ group ของผู้ใช้นั้น

**dev server** คัดลอก claim ใส่ request เหมือน JWT authorizer ของ API Gateway การตรวจสิทธิ์ใน Lambda จึงทำงานจริงทุกขั้น

**บน AWS**
- API ปฏิเสธ token แบบนี้
- dev sign-in ปิดอยู่บนทุก host ที่ไม่ใช่ localhost

| ผู้ใช้ตัวอย่าง | บทบาท | ใช้ทดสอบ |
|---|---|---|
| `s6609650011@student.example.ac.th` | student | กรณี ELIGIBLE |
| `s6609650012@student.example.ac.th` | student | NOT_ELIGIBLE (หน่วยกิตขาด) |
| `s6609650016@student.example.ac.th` | student | INCOMPLETE_DATA (ข้อมูลภาคเรียนขาด) — TC1 |
| `s6609650017@student.example.ac.th` | student | มีหนี้ค้างชำระ |
| `new.student@student.example.ac.th` | student | ไม่มีข้อมูลทะเบียน |
| `advisor.a@example.ac.th`, `advisor.b@example.ac.th` | instructor | ขอบเขตนักศึกษาในที่ปรึกษา — TC2 |
| `staff@example.ac.th` | staff | import ข้อมูลทะเบียน, ดูนักศึกษาทุกคน |
| `coordinator@example.ac.th` | coordinator, instructor | แก้หลักสูตรและดูประวัติ |

## 5. นำเข้าข้อมูลทะเบียน

Login เป็น `staff@example.ac.th` → **นำเข้าข้อมูลทะเบียน**:
1. upload `db/sample-registrar/registrar_2569-1.csv` ระบุภาค 1/2569
2. ลอง `registrar_with_errors.csv` (partial) และ `registrar_broken.csv` (failed)
3. upload ไฟล์เดิมซ้ำจะเห็นข้อความว่าเป็นไฟล์ซ้ำ

หรือจาก command line (บนเครื่อง token ของ staff ใช้ได้เลย):

```bash
TOKEN="$(printf '%s' '{"alg":"none"}' | base64 | tr -d '=').$(printf '%s' '{"sub":"dev","email":"staff@example.ac.th","email_verified":true,"token_use":"id","cognito:groups":["staff"]}' | base64 -w0 | tr -d '=' | tr '/+' '_-').dev"
python -c "import json,sys;print(json.dumps({'csv':open(sys.argv[1],encoding='utf-8').read(),'asOfYear':2569,'asOfSemester':1,'fileName':'registrar_2569-1.csv'}))" db/sample-registrar/registrar_2569-1.csv > /tmp/import.json
curl -s -X POST localhost:3001/api/registrar/imports -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" --data @/tmp/import.json
```

## 6. Failure test ที่ทำบนเครื่องได้

| Test | วิธี | ผลที่คาด |
|---|---|---|
| ฐานข้อมูลล่ม | `docker compose stop db` แล้ว reload `courses.html` | แถบ "แสดงข้อมูลที่บันทึกไว้ล่าสุด" พร้อมข้อมูลจาก cache, `/api/health` → 503, หน้าที่ต้อง login แสดง error ภาษาไทยพร้อมปุ่ม "ลองใหม่" |
| ฐานข้อมูลกลับมา | `docker compose start db` | หน้าเว็บกลับมาใช้ได้โดยไม่ต้อง restart server |
| ไฟล์ทะเบียนเสีย | upload `registrar_broken.csv` | batch failed ข้อมูลเดิมไม่ถูกแก้ |
| แก้พร้อมกัน | coordinator แก้รายการเดียวกันใน 2 แท็บ | บันทึกครั้งที่สองได้ข้อความ 409 |
| แก้ตรงใน DB | `UPDATE curriculum_courses …` ใน DBeaver | ประวัติแสดงการแก้พร้อม source "db" |
| บทบาทไม่ถูก | login เป็น student แล้วเปิด `curriculum-edit.html` | "ไม่มีสิทธิ์เข้าถึงหน้านี้" และ API ตอบ 403 ด้วย |

## 7. ทำไมไม่ใช้ LocalStack

เคยพิจารณา LocalStack เพื่อประหยัดเครดิต แต่ช่วยได้น้อยในโครงการนี้:

- ส่วนที่ต้องทดสอบบน AWS จริงคือ Cognito Hosted UI, JWT authorizer ของ API Gateway, RDS แบบ private และ CloudFormation กับ LabRole
  - การ emulate Cognito และ RDS เป็น feature เสียเงินของ LocalStack
  - การ emulate ไม่ได้พิสูจน์ว่าระบบจริงตั้งค่าถูก
- ส่วนที่ทดสอบบนเครื่องได้ (handler, SQL, migration, การตรวจสิทธิ์, frontend) ครอบคลุมดีกว่าด้วย handler จริง + PostgreSQL จริงข้างบน โดยไม่ต้องเรียน emulator เพิ่ม
- template ของ SAM ตรวจได้ด้วย `cfn-lint` และ unit test (`routes-parity.test.ts`) ทั้งบนเครื่องและใน CI
- โครงการทำคนเดียวและมีกำหนดส่งทุกสัปดาห์ เวลาที่ใช้เรียนและแก้ปัญหา LocalStack มากกว่าเครดิตที่ประหยัดได้
