# Architecture V5 — Infrastructure & Deployment Automation

กลุ่ม 12 · CS361 · ระบบข้อมูลหลักสูตรและตรวจสอบการสำเร็จการศึกษา

| | |
|---|---|
| คำถามของ V5 | ถ้าต้องสร้าง infrastructure หรือ deploy ระบบใหม่ ทีมทำซ้ำได้ถูกต้องและลดการตั้งค่าด้วยมือได้แค่ไหน |
| สถานะ | โค้ดเสร็จ (PR #140) รอผลรันจริงบน Learner Lab ตามคู่มือ `document/deploy/deploy-learner-lab.md` |
| Issues | #113–#120 (milestone V5) |
| หลักฐาน | E06–E12 ใน `document/final/evidence-index.md` |

## 1. สรุป

V4 สร้างทุกอย่างด้วยมือใน console ใช้เวลาหลายชั่วโมง ทำซ้ำไม่ได้ ต้องเปิด RDS เป็น public เพื่อรัน SQL ด้วย DBeaver และต้องพิมพ์ password เอง V5 ไม่เปลี่ยน runtime architecture หลัก แต่เปลี่ยน**วิธีสร้าง**ระบบทั้งหมด:

| ส่วน | V4 (มือ) | V5 (อัตโนมัติ) |
|---|---|---|
| Infrastructure | คลิกใน console + คำสั่ง CLI ทีละขั้น | AWS SAM 2 stack: `infra/data.yaml`, `infra/app.yaml` |
| ฐานข้อมูล | public endpoint จำกัดด้วย security group | **private** (ไม่มี public IP) รับเฉพาะจาก security group ของ Lambda |
| Schema และ seed | รัน SQL ใน DBeaver ทีละไฟล์ | migration มีเลขลำดับ `db/migrations/` รันโดย Lambda `db-admin` ใน VPC บันทึกใน `schema_migrations` พร้อม checksum |
| Password DB | พิมพ์เองใส่ env ของ Lambda | Secrets Manager สร้างให้ แล้ว CloudFormation resolve ตอน deploy |
| Config ของเว็บ | แก้ `config.js` ด้วยมือ | สร้างจาก stack outputs ทุกครั้งที่ deploy |
| Deploy | หลายสิบขั้น | `scripts/deploy.sh` คำสั่งเดียวจาก CloudShell พร้อม smoke test และ log |
| ทดสอบก่อน merge | ไม่มี | GitHub Actions CI: typecheck, tests, migration บน Postgres จริง, package, cfn-lint |

## 2. Architecture diagram (V5: workflow การสร้างและ deploy)

```mermaid
flowchart LR
  subgraph DEV["Developer"]
    GH["GitHub repo<br/>PR + CI"]
    CS["AWS CloudShell<br/>scripts/deploy.sh"]
  end
  GHA["GitHub Actions CI<br/>typecheck · tests · migrations on Postgres<br/>Lambda package · cfn-lint"]
  GH --> GHA
  GH -- "git pull" --> CS
  CS -- "sam deploy" --> CFN["CloudFormation"]
  CFN --> DATA["stack g12-data<br/>SG ×2 · DB subnet group<br/>Secrets Manager · RDS (private)"]
  CFN --> APP["stack g12-app<br/>S3 site · Cognito · Lambda api + db-admin<br/>HTTP API + JWT · alarms + SNS"]
  CS -- "aws lambda invoke migrate" --> DBA["Lambda db-admin (in VPC)"]
  DBA -- "TLS" --> RDS[("RDS PostgreSQL<br/>schema_migrations")]
  CS -- "aws s3 sync (config.js from outputs)" --> S3["S3 site"]
  CS -- "curl smoke test" --> API["HTTP API"]
  CS -- "tee" --> EV["evidence/v5/*.log, *.json"]
```

runtime (เว็บ → Cognito → HTTP API → Lambda → RDS) เหมือน V4 ยกเว้น RDS ที่เป็น private แล้ว ดู diagram ฉบับรวมใน `document/v7/architecture-v7.md`

## 3. Components

| Component | หน้าที่ | Stack / ไฟล์ |
|---|---|---|
| Security groups | `lambda` (ขาออกอย่างเดียว), `db` (รับ 5432 จาก `lambda` เท่านั้น) | `g12-data` |
| DB subnet group | default VPC ≥ 2 AZ (`deploy.sh` หาให้) | `g12-data` |
| DB secret | password 32 ตัวอักษร ไม่มีเครื่องหมาย (ใช้ใน URL ได้) ไม่ตั้งชื่อเพื่อให้สร้างใหม่ได้ทันที | `g12-data` |
| RDS PostgreSQL 16 | single-AZ, encrypted, backup 7 วัน, `DeletionPolicy: Snapshot`, pin engine version | `g12-data` |
| S3 site | เว็บผ่าน REST endpoint แบบ HTTPS (Learner Lab ไม่มี CloudFront) | `g12-app` |
| Cognito | pool, 4 groups, SPA client (PKCE), perf client (สำหรับ load test), domain | `g12-app` |
| Lambda `api` | router + การตรวจสิทธิ์ + graduation engine (LabRole, ใน VPC) | `g12-app` |
| Lambda `db-admin` | `migrate`, `status`, `baseline`, `seed-sample` (ไม่มี route ใน API) | `g12-app` |
| HTTP API | 19 route (9 public, 10 ผ่าน JWT authorizer), throttling, CORS, access log | `g12-app` |
| Alarms + SNS | Lambda errors/throttles, API 5xx, RDS CPU/storage → email | `g12-app` |
| Migration runner | `backend/src/lib/migrate.ts`: advisory lock, 1 transaction ต่อไฟล์, หยุดถ้าไฟล์ที่รันแล้วถูกแก้ | ใช้ร่วมระหว่าง Lambda กับ `npm run db:migrate` |
| Scripts | `deploy.sh`, `teardown.sh`, `seed-users.sh`, `get-token.sh`, `e2e-roles.sh` | `scripts/` |
| CI | `.github/workflows/ci.yml` | GitHub Actions |

## 4. ลำดับการ deploy (`scripts/deploy.sh`)

1. **preflight:** credentials, region, เครื่องมือ, git SHA (บอกว่ามีไฟล์ที่ยังไม่ commit หรือไม่)
2. **build:** `npm ci` → `npm test` → `npm run package` (zip เดียวใช้ทั้ง 2 function)
3. **network lookup:** default VPC และ subnet
4. **`sam deploy g12-data`:** engine version ใช้ค่าเดิมของ stack ถ้ามี เพื่อไม่ให้ upgrade โดยไม่ตั้งใจ
5. **`sam deploy g12-app`:** ส่ง output ของ data stack เป็น parameter (ไม่ใช้ cross-stack export เพื่อไม่ให้ stack ล็อกกัน)
6. **`db-admin migrate`:** แล้ว `status` บันทึก JSON
7. **frontend:** สร้าง `config.js` จาก outputs แล้ว `s3 sync`
8. **smoke test:**
   - `/health` 200
   - route สาธารณะ 200
   - route private ไม่มี token 401
   - หน้าเว็บ 200
   - `config.js` ถูกต้อง
9. **บันทึก stack events:** และ outputs (ไม่มี secret) ลง `evidence/v5/`

script รันซ้ำได้ (idempotent) ถ้าไม่มีอะไรเปลี่ยน CloudFormation จะข้าม ถ้า session หมดกลางทาง CloudFormation ทำต่อฝั่ง server แล้วรันซ้ำใน session ใหม่ได้

## 5. Architecture Decision Records

### ADR-V5-1 · ใช้ AWS SAM (CloudFormation) เป็น IaC

- **บริบท:** ต้องสร้างทั้งระบบซ้ำได้ใน Learner Lab ที่มีแค่ `LabRole` และ credentials หมดอายุทุก 4 ชั่วโมง
- **ทางเลือก**

  | ทางเลือก | ปัญหา |
  |---|---|
  | AWS CDK | `cdk bootstrap` ต้องสร้าง IAM role ทำไม่ได้ใน Learner Lab |
  | Terraform | ต้องจัดการ state file เอง (ไม่มีที่เก็บร่วม) และต้องติดตั้งเพิ่มใน CloudShell |
  | Console + script CLI | ทำซ้ำได้แต่ไม่มี desired state ตรวจ drift ไม่ได้ |
  | **AWS SAM** | มีใน CloudShell อยู่แล้ว ใช้ CloudFormation ที่ไม่ต้องมี state file ใส่ `Role: LabRole` ได้ |

- **ตัดสินใจ:** SAM โดยห้ามใช้ feature ที่สร้าง role อัตโนมัติ (`Policies`, `DeploymentPreference`, `ScheduleV2`) มี unit test ตรวจว่า template ไม่มี `AWS::IAM::*` และทุก function ใช้ LabRole
- **Trade-off:** ใช้ least-privilege IAM ไม่ได้ ไปจำกัดสิทธิ์ที่ระดับฐานข้อมูลแทนใน V7 (ADR-V7-3)

### ADR-V5-2 · แยก 2 stack ตาม lifecycle (`g12-data`, `g12-app`)

- **ทางเลือก:** 1 stack (ง่ายสุด), 2 stack, 4 stack (web/auth/data/app ตาม design เดิม)
- **ตัดสินใจ:** 2 stack
- **เหตุผล**
  - RDS สร้างช้า (~15 นาที) และมีข้อมูล ถ้าอยู่ stack เดียวกับ app ทุกครั้งที่ app deploy พลาดแล้ว rollback จะเสียเวลามาก และเสี่ยงต่อข้อมูล
  - 4 stack เพิ่มขั้นตอนและลำดับการ deploy โดยไม่ได้ประโยชน์เพิ่มสำหรับทีม 1 คน
- **Trade-off:** Cognito อยู่ใน app stack ถ้าลบ app stack ผู้ใช้ทดสอบจะหาย (ใช้ `seed-users.sh` สร้างใหม่ได้)

### ADR-V5-3 · RDS แบบ private + Lambda `db-admin` สำหรับ migration

- **บริบท:** V4 เปิด RDS เป็น public เพื่อให้ DBeaver รัน SQL ได้ เป็น attack surface และมีค่า public IPv4
- **ตัดสินใจ**
  - `PubliclyAccessible: false`
  - migration รันจาก Lambda ใน VPC โดยใช้ runner ที่มี checksum + advisory lock
  - ประวัติอยู่ใน `schema_migrations`
- **ทางเลือก:** bastion EC2 หรือ SSM tunnel (เพิ่มค่าใช้จ่ายและต้องดูแล), เปิด public ชั่วคราว (เกิด drift)
- **Trade-off**
  - DBeaver เข้าตรงไม่ได้อีก
  - การแก้ข้อมูลฉุกเฉินต้องทำผ่าน `db-admin` หรือ deploy ใหม่
  - ไฟล์ที่ migrate แล้วห้ามแก้ (runner หยุดทันที) การเปลี่ยน schema ต้องเพิ่มไฟล์ใหม่เสมอ

### ADR-V5-4 · Password จาก Secrets Manager แบบ dynamic reference

- **ตัดสินใจ:** template สร้าง secret เอง แล้วใช้ `{{resolve:secretsmanager:...}}` ใส่ใน RDS และ `DATABASE_URL` ของ Lambda
- **ทางเลือก**
  - Lambda อ่าน secret ตอน runtime: ต้องมี NAT ($32/เดือน) หรือ interface endpoint ($7/เดือน) เพราะ Lambda อยู่ใน VPC
  - `ManageMasterUserPassword`: ต้องใช้ service-linked role
- **Trade-off:** password ไม่อยู่ใน repo และไม่มีใครพิมพ์ แต่คนที่อ่าน configuration ของ Lambda ได้จะเห็น (ยอมรับได้ใน lab ที่มีผู้ใช้คนเดียว)

### ADR-V5-5 · Deploy จาก CloudShell, GitHub Actions ทำ CI อย่างเดียว

- **บริบท:** credentials ของ Learner Lab หมดทุก 4 ชั่วโมง และสร้าง IAM user หรือ OIDC role ไม่ได้ ถ้าใส่ key ใน GitHub ก็ใช้ไม่ได้หลังหมดอายุ และเสี่ยงรั่ว
- **ตัดสินใจ:** CI ตรวจคุณภาพทุก PR (typecheck, tests, migration บน Postgres service, package, cfn-lint) ส่วน deploy ทำด้วย script จาก CloudShell ที่ใช้ credentials ของ session
- **Trade-off:** ยังไม่ใช่ continuous deployment ต้องมีคนกดรัน แต่รันคำสั่งเดียวและมี log ทุกครั้ง

### ADR-V5-6 · สร้าง `config.js` จาก stack outputs

ค่า API URL, Cognito domain และ client ID เปลี่ยนทุกครั้งที่สร้างใหม่ การแก้มือเป็นจุดที่ผิดบ่อยที่สุดใน V4 script จึงเขียน `config.js` ลง stage directory ตอน upload โดยไม่แก้ไฟล์ใน repo (คง branch localhost ไว้สำหรับ dev)

## 6. ส่วนที่ยังทำด้วยมือ (ระบุตามจริง)

| ขั้น | เหตุผล |
|---|---|
| Start Lab / เปิด CloudShell / `git clone` | เป็นขั้นตอนของ Learner Lab |
| ยืนยันอีเมล SNS | AWS บังคับให้เจ้าของอีเมลกดยืนยัน |
| ตั้งรหัสผ่าน test user ใน `users.local.csv` | ไม่เก็บรหัสผ่านใน repo |
| ดาวน์โหลด log จาก CloudShell เข้า repo | CloudShell ไม่มี git credentials ของผู้พัฒนา |
| ปิดระบบ V4 เดิม | สร้างด้วยมือ จึงต้องลบด้วยมือ (ครั้งเดียว) |

## 7. ผลการทดสอบ (เติมจากผลรันจริงเท่านั้น)

| การทดสอบ | เกณฑ์ผ่าน | ผล | หลักฐาน |
|---|---|---|---|
| CI บน PR | ทุก job เขียว | ผ่าน: backend 27 s, templates 16 s (PR #140) | E08 |
| Deploy ครั้งแรก | `DEPLOY OK` + smoke test ผ่านทุกข้อ | รอผลจริง | E09 |
| Deploy ซ้ำโดยไม่เปลี่ยนอะไร | ผ่าน และ stack ไม่มีการเปลี่ยนแปลง | รอผลจริง | E09 |
| Teardown → rebuild จาก DB ว่าง | `TEARDOWN OK` + `DEPLOY OK` + e2e matrix ผ่าน, บันทึกเวลารวม | รอผลจริง | E10, E11 |
| Migration history | `historyOk: true`, `forceSsl` และ TLS เปิด | รอผลจริง | E12 |

## 8. ข้อจำกัดและสิ่งที่ควรทำต่อ

- ยังไม่มี continuous deployment (ข้อจำกัดของ credentials ใน Learner Lab) ในบัญชีจริงควรใช้ GitHub OIDC + deploy role
- password ของ Lambda อ่านได้จาก configuration ในบัญชีจริงควรใช้ VPC endpoint + Secrets Manager ตอน runtime หรือ RDS IAM authentication
- ข้อมูลทดสอบและผู้ใช้ทดสอบยังสร้างด้วย script แยก (`seed-users.sh`, `seed-sample`)
- RDS single-AZ (Learner Lab ไม่รองรับ Multi-AZ) ใช้ backup + snapshot + restore drill แทน (V7)
