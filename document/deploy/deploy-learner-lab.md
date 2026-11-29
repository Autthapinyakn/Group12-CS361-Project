# คู่มือ Deploy ระบบบน AWS Academy Learner Lab (V5–V7, IaC)

คู่มือนี้ใช้สร้าง ทดสอบ วัดผล และลบระบบทั้งหมดด้วย **AWS SAM + script** จาก **AWS CloudShell** แทนการคลิกใน console แบบ V4

ภาคผนวก A มีขั้นตอนแบบมือของ V4 สำหรับอ้างอิง

ทุกขั้นตอนเก็บ log ลง `evidence/` อัตโนมัติ เพื่อใช้เป็นหลักฐานในรายงาน **ห้ามแก้ไขหรือแต่ง log**

```
CloudShell ──scripts/deploy.sh──► CloudFormation (SAM)
                                   ├─ g12-data : Security groups, DB subnet group, Secret, RDS (private)
                                   └─ g12-app  : S3 site, Cognito, Lambda api + db-admin, HTTP API, Alarms/SNS
             ──aws lambda invoke──► db-admin (ใน VPC) ──► migrate ──► RDS
             ──aws s3 sync────────► S3 site (config.js สร้างจาก stack outputs)
             ──curl───────────────► smoke test
```

## 0. กติกา Learner Lab ที่ต้องรู้ก่อน

| กติกา | ผลต่อการ deploy |
|---|---|
| ใช้ region **us-east-1** | script ตั้ง `AWS_REGION=us-east-1` ให้ |
| สร้าง IAM role ไม่ได้ ใช้ได้แค่ **LabRole** | template ใส่ `Role: LabRole` ทุก function และไม่มี resource `AWS::IAM::*` (มี test ตรวจ) |
| session 4 ชั่วโมง credentials หมดอายุพร้อม session | เริ่ม deploy เมื่อเหลือเวลา session **อย่างน้อย 45 นาที** (RDS สร้างนาน ~15 นาที) ถ้า session หมดกลางทาง CloudFormation ยังทำต่อฝั่ง server ได้ ให้รัน `deploy.sh` ซ้ำใน session ใหม่ |
| RDS คิดเงินต่อแม้กด End Lab | หยุด RDS เมื่อไม่ใช้ (ข้อ 9) |
| เครดิต $50 หมดแล้วบัญชีถูกล้าง | ดูงบในหน้า Lab (AWS Details → Budget) ทุกครั้ง |
| CloudShell home มีพื้นที่แค่ 1 GB | script ใช้ `npm_config_cache=/tmp/npm-cache` |

ตอนนี้ระบบ V4 ที่สร้างด้วยมือยังรันอยู่ ระบบ IaC ใช้ชื่อ resource ไม่ซ้ำกัน จึงสร้างคู่ขนานได้ เมื่อระบบใหม่ผ่าน e2e แล้วให้ปิด V4 ตามข้อ 10

## 1. เตรียม CloudShell (ครั้งแรก)

1. เข้า AWS Academy → Learner Lab → **Start Lab** รอไฟเขียว → คลิก **AWS** เปิด console
2. เปิด **CloudShell** (ไอคอน `>_` แถบบน) ตรวจว่า region มุมขวาบนเป็น N. Virginia
3. ตรวจเครื่องมือ (CloudShell มี AWS CLI, SAM CLI, Node.js, git, jq, zip อยู่แล้ว):

   ```bash
   aws --version; sam --version; node --version; jq --version
   ```

   ถ้า Node.js ต่ำกว่า 20 ให้ใช้ nvm ที่มีใน CloudShell: `nvm install 22 && nvm use 22`

4. clone repo (ครั้งต่อไปใช้ `git pull`):

   ```bash
   git clone https://github.com/Autthapinyakn/Group12-CS361-Project.git
   cd Group12-CS361-Project
   git switch main        # หรือ branch ที่จะทดสอบ เช่น feature/v5-iac
   ```

## 2. Spike: ตรวจขีดจำกัดของบัญชี (ครั้งแรก, ~10 นาที)

ผลข้อนี้ใช้เป็นหลักฐานของ issue #113 บันทึกลงไฟล์:

```bash
mkdir -p evidence/v5
{
  date -u
  echo "== versions"; aws --version; sam --version; node --version
  echo "== caller"; aws sts get-caller-identity --query Arn --output text
  echo "== lambda account limits"; aws lambda get-account-settings --query AccountLimit
  echo "== account public access block"; aws s3control get-public-access-block --account-id "$(aws sts get-caller-identity --query Account --output text)" 2>&1
  echo "== postgres 16 versions"; aws rds describe-db-engine-versions --engine postgres --query "DBEngineVersions[?starts_with(EngineVersion,'16.')].EngineVersion" --output text
} | tee evidence/v5/spike.txt
```

**ตรวจผล**
- `ConcurrentExecutions` คือขีด concurrency ของ Lambda (Learner Lab มักได้ 10) ใช้ตีความผลโหลดใน V6
- ถ้า account public access block เป็น `BlockPublicPolicy: true` เว็บจะเปิดแบบ public ไม่ได้ ให้แจ้งก่อน deploy
  - ถ้าได้ `NoSuchPublicAccessBlockConfiguration` แปลว่าไม่ได้บล็อก ใช้ได้

## 3. Deploy ครั้งแรก (~25–35 นาที)

```bash
scripts/deploy.sh --alert-email <อีเมลของคุณ> --seed-sample
```

script ทำตามลำดับ (ดูเวลาแต่ละขั้นใน log):

1. **preflight:** ตรวจ credentials, เครื่องมือ, git SHA
2. **build:** `npm ci` → `npm test` → `npm run package` ได้ `backend/lambda.zip`
3. **network lookup:** หา default VPC และ subnet (ต้องมี ≥ 2 AZ)
4. **data stack `g12-data`:**
   - security groups, DB subnet group
   - Secrets Manager สร้าง password เอง
   - RDS PostgreSQL 16 แบบ private (~15 นาที)
5. **app stack `g12-app`:** S3 site, Cognito (pool, 4 groups, client, domain), Lambda `api` + `db-admin`, HTTP API + JWT authorizer, alarms + SNS
6. **migrations:** เรียก `db-admin migrate` (Lambda อยู่ใน VPC เพราะ RDS ไม่มี public IP) แล้ว `status` บันทึกเป็น `evidence/v5/db-status-*.json`
   - `--seed-sample` จะ import ข้อมูลทะเบียนตัวอย่าง 9 คนด้วย
7. **frontend:** สร้าง `config.js` จาก stack outputs (API URL, Cognito domain, client ID) แล้ว `aws s3 sync`
8. **smoke test:**
   - `/health` = 200 + `"database":"ok"`
   - `/curricula` = 200
   - `/graduation/me` ไม่มี token = 401
   - หน้าเว็บ = 200
   - `config.js` ชี้ API ถูกต้อง
9. **stack events:** บันทึกเป็น JSON และ `outputs-*.env` (ไม่มี secret)

**ผลที่ต้องเห็น:** บรรทัดสุดท้ายเป็น `DEPLOY OK` พร้อม URL ของเว็บและ API

**หลังจากนั้น**
- ยืนยันอีเมล SNS ("AWS Notification – Subscription Confirmation") **ขั้นนี้ยังต้องทำมือ**
- ดาวน์โหลด log มาเก็บใน repo: CloudShell → Actions → Download file → `evidence/v5/deploy-<เวลา>.log` (หรือ commit/push จาก CloudShell ถ้าตั้งค่า git credentials ไว้)

## 4. สร้างผู้ใช้ทดสอบ

```bash
cp scripts/users.example.csv scripts/users.local.csv
nano scripts/users.local.csv     # เปลี่ยน CHANGE-ME-Aa1 เป็นรหัสผ่านจริง (≥10 ตัว มีตัวใหญ่ ตัวเล็ก ตัวเลข)
scripts/seed-users.sh
```

**ไฟล์ `users.local.csv`**
- อยู่ใน `.gitignore` **ห้าม commit**
- ใช้อีเมลโดเมน `example.ac.th` ที่ตรงกับข้อมูลทะเบียนสังเคราะห์:
  - นักศึกษา `s6609650016…`
  - อาจารย์ `advisor.b@…`
  - เจ้าหน้าที่ `staff@…`
  - ผู้ดูแลหลักสูตร `coordinator@…`

**ผู้ทดสอบจริง**
- เพิ่มอีเมลจริงโดยเว้นช่อง password ว่าง Cognito จะส่งรหัสชั่วคราวทางอีเมล
- แก้ CSV ข้อมูลทะเบียนให้อีเมลตรงกับผู้ทดสอบ (ดู `document/v4/user-testing-v4.md`)

## 5. ตรวจระบบแบบ end-to-end

```bash
scripts/e2e-roles.sh
```

- ทดสอบ route สำคัญกับ 6 identity: guest, student, instructor, staff, coordinator และ token ปลอม
- เทียบ status ที่ได้กับที่คาด (200/400/401/403)
- ผลบันทึกที่ `evidence/v7/e2e-roles-*.log`
- ต้องจบด้วย `E2E ROLES OK` (exit code = จำนวนช่องที่ไม่ผ่าน)

ทดสอบในเบราว์เซอร์ต่อ (เก็บ screenshot ไว้ใน `evidence/v7/screenshots/`):

| ผู้ใช้ | หน้า | ที่ต้องเห็น |
|---|---|---|
| ไม่ login | `courses.html`, `program.html#requirements`, `qa.html` | ข้อมูลแสดงโดยไม่ต้อง login |
| student | `graduation-requirements.html` | ผลของตนเอง (TC1) |
| instructor | `graduation-status.html` | เฉพาะนักศึกษาในที่ปรึกษา 6609650016 = INCOMPLETE_DATA (TC2) |
| staff | `registrar-import.html` | import `registrar_with_errors.csv` → partial, `registrar_broken.csv` → failed, ไฟล์ซ้ำ → 409 |
| coordinator | `curriculum-edit.html` | แก้รายวิชา → ประวัติมีอีเมลผู้แก้, แก้ซ้อน 2 แท็บ → 409 |

## 6. Rebuild rehearsal (หลักฐานหลักของ V5, issue #119)

ลบระบบทั้งหมดแล้วสร้างใหม่จาก repo ใน DB ว่าง ให้ทำเมื่อ session เหลือ **≥ 2 ชั่วโมง**:

```bash
scripts/teardown.sh                               # พิมพ์ g12-app เพื่อยืนยัน; log -> evidence/v5/teardown-*.log
scripts/deploy.sh --seed-sample                   # log -> evidence/v5/deploy-*.log
scripts/seed-users.sh
scripts/e2e-roles.sh
```

**ข้อควรรู้**
- **เวลาลบ:** การลบ `g12-data` ต้องรอ AWS ปล่อย network interface ของ Lambda ใช้เวลา 20–40 นาทีได้ (นับเป็นส่วนหนึ่งของเวลาที่วัด)
- **Snapshot:** RDS มี `DeletionPolicy: Snapshot` จึงเหลือ final snapshot ไว้ (ใช้ในข้อ 8 ได้ แต่มีค่าเก็บ)
- **ผลที่ต้องบันทึก:**
  - เวลารวมของ teardown และ deploy (บรรทัด `TOTAL:`)
  - ขั้นที่ยังทำมือ (ยืนยัน SNS, รหัสผ่าน test users)
  - ผล smoke test และ e2e หลัง rebuild

## 7. วัดผล V6 (performance & cost)

ใช้ `perf/README.md` (k6 + Logs Insights) **สรุปเงื่อนไขการวัด:**
- environment เดียวกัน ข้อมูลชุดเดียวกัน วันเดียวกัน
- เปลี่ยนทีละอย่าง: baseline → esbuild → cache → memory
- รอบละ 3 นาที รัน 3 ครั้ง แล้วใช้ median

ตัวเลือกที่ใช้:

```bash
scripts/deploy.sh --build esbuild --skip-tests      # ขั้น esbuild
scripts/deploy.sh --memory 1024 --skip-tests        # memory sweep
scripts/deploy.sh --nonce cold-$(date +%s)          # บังคับ execution environment ใหม่
```

## 8. Restore drill (V7, issue #134)

1. เขียน marker row (เวลา T0) ผ่านหน้า curriculum editor หรือ import
2. สร้าง manual snapshot:

   ```bash
   DB=$(aws cloudformation describe-stacks --stack-name g12-data --query "Stacks[0].Outputs[?OutputKey=='DbInstanceId'].OutputValue" --output text)
   aws rds create-db-snapshot --db-instance-identifier "$DB" --db-snapshot-identifier g12-drill-$(date +%Y%m%d%H%M)
   aws rds wait db-snapshot-available --db-snapshot-identifier g12-drill-<เวลา>
   ```

3. เขียน marker row ที่สอง (เวลา T1)
4. restore โดย update data stack เดิม แล้ว app stack จะได้ endpoint ใหม่ให้อัตโนมัติ:

   ```bash
   time scripts/deploy.sh --snapshot g12-drill-<เวลา> --skip-tests
   ```

5. **ผลที่ต้องได้**
   - marker แรกยังอยู่ marker ที่สองหายไป
   - **RPO** = เวลาระหว่าง snapshot ถึง T1
   - **RTO** = เวลาของคำสั่งในข้อ 4 จนถึง smoke test ผ่าน
6. **ข้อควรระวัง:** หลัง restore ต้องส่ง `--snapshot` เดิมทุกครั้งที่ deploy (script จำค่าจาก stack ให้) ถ้าล้างค่า CloudFormation จะสร้าง DB ว่างใหม่แทน

## 9. ควบคุมค่าใช้จ่าย

```bash
# หยุด RDS เมื่อจบงานแต่ละวัน (Lambda/API/S3 ไม่มีค่าใช้จ่ายถ้าไม่มี request)
aws rds stop-db-instance --db-instance-identifier "$(aws cloudformation describe-stacks --stack-name g12-data --query "Stacks[0].Outputs[?OutputKey=='DbInstanceId'].OutputValue" --output text)"
# เปิดอีกครั้ง (~5 นาที)
aws rds start-db-instance --db-instance-identifier <id>
```

- RDS ที่หยุดไว้จะเปิดเองหลัง 7 วัน
- snapshot ที่ไม่ใช้แล้วให้ลบ: `aws rds delete-db-snapshot --db-snapshot-identifier <id>`
- **ช่วงส่งงาน 3–4 ธ.ค. ต้องเปิดระบบไว้** ให้อาจารย์และเพื่อนทดลองได้

## 10. ปิดระบบ V4 ที่สร้างด้วยมือ (issue #136)

ทำหลังระบบ IaC ผ่าน e2e แล้วเท่านั้น ต้องตรวจชื่อทุกครั้งก่อนลบ (อย่าลบ resource ที่ขึ้นต้นด้วย `g12-`):

1. **API Gateway:** ลบ HTTP API ของ V4 (id `aekfus24ab`)
2. **Lambda:** ลบ function ของ V4 (`cs361-api` หรือชื่อที่ใช้)
3. **RDS:** instance V4 → Delete → เลือก **Create final snapshot** (เก็บประวัติ V4 ไว้)
4. **Cognito:** user pool เดิม (`us-east-1_is2j9avr9`) → ลบหลังย้ายผู้ทดสอบมาที่ pool ใหม่แล้ว
5. **S3:** bucket เว็บเดิม `group12-cs361-v1-2026` → วาง `index.html` ที่ลิงก์ไป URL ใหม่ หรือลบ
6. บันทึกรายการที่ลบหรือเก็บไว้ลง `evidence/v7/decommission-v4.txt`

## 11. แก้ปัญหา

| อาการ | สาเหตุที่เป็นไปได้ | วิธีแก้ |
|---|---|---|
| `no AWS credentials` | lab ยังไม่เริ่ม หรือ session หมด | Start Lab แล้วเปิด CloudShell ใหม่ |
| data stack `CREATE_FAILED` ที่ `Database` | engine version ไม่มีใน region หรือ instance class ไม่ได้รับอนุญาต | ดู Events ใน console, ลบ stack แล้ว deploy ใหม่ด้วย `DbInstanceClass` อื่น |
| app stack ล้มที่ `UserPoolDomain` | domain `g12-cs361-<account>` ยังถูกจองจากการลบครั้งก่อน | รอ 1–2 นาทีแล้ว deploy ใหม่ |
| app stack ล้มที่ `SiteBucketPolicy` (Access Denied) | account-level public access block เปิดอยู่ | ตรวจผลข้อ 2 แจ้งผู้สอน หรือใช้เว็บบน local แทน |
| `db-admin migrate` timeout | Lambda เข้า RDS ไม่ได้ | ตรวจว่า DB security group รับจาก Lambda SG (มาจาก template), RDS สถานะ available |
| migration error `changed after it was applied` | มีคนแก้ไฟล์ migration ที่รันแล้ว | คืนไฟล์เดิม แล้วสร้าง migration เลขถัดไปแทน |
| เว็บ login แล้ว `redirect_mismatch` | เปิดเว็บด้วย URL อื่นที่ไม่ใช่ SiteUrl | ใช้ URL จาก output `SiteUrl` (`https://<bucket>.s3.us-east-1.amazonaws.com/...`) |
| API ตอบ 401 ทั้งที่ login แล้ว | token หมดอายุ (60 นาที) | ออกจากระบบแล้วเข้าใหม่ |
| API ตอบ 429 | ชน throttle (20 rps, POST บางเส้น 1 rps) | ลดโหลด หรือ deploy ใหม่พร้อมปรับ `ThrottleRate` |
| `/health` 503 | RDS หยุดหรือกำลังเปิด | `aws rds start-db-instance` แล้วรอ ~5 นาที |
| teardown ค้างที่ data stack นาน | รอ ENI ของ Lambda ถูกปล่อย | รอได้ (script poll ทุก 60 วินาที) |

---

## ภาคผนวก A — ขั้นตอนแบบมือของ V4 (อ้างอิง)

V4 สร้างทุกอย่างผ่าน console และ CloudShell ทีละขั้น:

1. **S3:** เปิดผ่าน REST endpoint แบบ HTTPS (ปิด Block Public Access + bucket policy `s3:GetObject`)
2. **RDS PostgreSQL 16:** single-AZ, public endpoint แต่ security group จำกัดเฉพาะ Lambda และ IP ผู้พัฒนา
3. **SQL:** รัน schema และ seed ด้วย DBeaver ทีละไฟล์
4. **Lambda:** อัปโหลด `lambda.zip` ใส่ LabRole, VPC, env `DATABASE_URL`
5. **Cognito:** pool, 4 groups, app client (callback = URL HTTPS ของ S3)
6. **HTTP API:** route 19 เส้น + JWT authorizer + throttling + CORS (ผ่าน CloudShell)
7. **Alarms:** CloudWatch alarms + SNS
8. **Frontend:** แก้ `config.js` ด้วยมือแล้วอัปโหลด

**ปัญหาของวิธีนี้ (เหตุผลที่ทำ V5):**
- ทำซ้ำได้ยาก ใช้เวลาหลายชั่วโมง
- ค่าที่ตั้งด้วยมืออาจ drift
- password DB ต้องพิมพ์เอง
- ต้องเปิด RDS เป็น public เพื่อรัน SQL

ประวัติขั้นตอนเต็มของ V4 อยู่ใน git history ของไฟล์นี้ (commit `8144a21`)
