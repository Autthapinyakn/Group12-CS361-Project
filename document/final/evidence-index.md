# Evidence Index — กลุ่ม 12

รายการหลักฐานที่ Final Report อ้างด้วยรหัส `[Exx]` แต่ละรายการต้องลิงก์ไปที่ไฟล์หรือหน้าที่ตรวจได้จริง

**กติกา**
- ช่อง "สถานะ" เป็น ✅ ได้ก็ต่อเมื่อไฟล์ผลจริงถูก commit หรือหน้าเว็บเปิดได้แล้วเท่านั้น
- ระหว่างรอผลให้เขียน "รอผลจริง"
- **ห้ามเติมตัวเลขหรือผลที่ไม่ได้มาจากการรันจริง**

ลิงก์ของ repo: `https://github.com/Autthapinyakn/Group12-CS361-Project` (เขียนย่อเป็น `repo`)

## A. ระบบและสถาปัตยกรรม

| ID | หลักฐาน | ที่อยู่ | ใช้ในส่วนรายงาน | สถานะ |
|---|---|---|---|---|
| E01 | URL ระบบ V7 และบัญชีทดสอบ (ไม่มีข้อมูลส่วนบุคคล) | ใส่หลัง deploy (`evidence/v5/deploy-*.log` บรรทัด Site URL) | 1, 2 | รอผลจริง |
| E02 | Architecture diagram V7 (Mermaid + draw.io แก้ได้) | `document/v7/architecture-v7.md`, `document/v7/architecture-v7.drawio` | 2 | รอผลจริง |
| E03 | Diagram V2, V3, V4 (ใช้เล่า architecture evolution) | `document/v2/`, `document/v3/Group12-CS361-V3.png`, `document/v4/Group12-CS361-V4.png` | 3 | ✅ |
| E04 | ADR ฉบับเต็ม V4–V7 + ADR index | `document/v4/architecture-v4.md` §8, `document/v5–v7/architecture-*.md` | 3 | รอผลจริง (V5–V7) |
| E05 | ER diagram V1–V7 | `document/er/er-diagram-v1-v7.mmd`, `.png` | 2, 3 | ✅ (ต้องอัปเดตเป็น V7 ที่สร้างจริง) |

## B. V5 — Automation

| ID | หลักฐาน | ที่อยู่ | ใช้ในส่วนรายงาน | สถานะ |
|---|---|---|---|---|
| E06 | IaC templates | `infra/data.yaml`, `infra/app.yaml` | 4 | ✅ (PR #140, #142) |
| E07 | Deploy/teardown scripts + README ขั้นตอนทำซ้ำ | `scripts/`, `README.md`, `document/deploy/deploy-learner-lab.md` | 4 | รอผลจริง |
| E08 | CI run (typecheck, tests, migrations บน Postgres, cfn-lint) | GitHub Actions ของ PR #140 (backend 27 s, templates 16 s) และ PR ถัดไป | 4, 7 | ✅ PR #140 |
| E09 | Log deploy ครั้งแรก (มีเวลาเริ่ม/จบ และ smoke test) | `evidence/v5/deploy-*.log` | 4 | รอผลจริง |
| E10 | Log teardown → rebuild จาก DB ว่าง พร้อมเวลารวม | `evidence/v5/teardown-*.log`, `evidence/v5/deploy-*.log` | 4 | รอผลจริง |
| E11 | CloudFormation stack events หลัง rebuild | `evidence/v5/stack-events-*.json` | 4 | รอผลจริง |
| E12 | Migration history (`db-admin status`) | `evidence/v5/db-status-*.json` | 4 | รอผลจริง |

## C. V6 — Performance & Cost

| ID | หลักฐาน | ที่อยู่ | ใช้ในส่วนรายงาน | สถานะ |
|---|---|---|---|---|
| E13 | k6 scripts + วิธีรัน | `perf/k6/`, `perf/README.md`, `scripts/perf-run.sh` | 5 | ✅ (PR #141) |
| E14 | Dataset ที่ใช้วัด (generator + จำนวนนักศึกษา/แถว) | `db/sample-registrar/generate_samples.py`, `evidence/v6/dataset.txt` | 5 | รอผลจริง |
| E15 | Baseline: k6 summary + Logs Insights (duration, initDuration, dbMs, queries) | `evidence/v6/baseline/` | 5 | รอผลจริง |
| E16 | หลัง esbuild bundle | `evidence/v6/esbuild/` | 5 | รอผลจริง |
| E17 | หลัง cache + Cache-Control | `evidence/v6/cache/` | 5 | รอผลจริง |
| E18 | Memory sweep | `evidence/v6/memory/` | 5 | รอผลจริง |
| E19 | Cold start 20 ครั้งต่อ configuration | `evidence/v6/cold-start/` | 5 | รอผลจริง |
| E20 | ตาราง before–after + cost model | `document/v6/architecture-v6.md` §ผลการวัด | 5 | รอผลจริง |

## D. Quality, Security, Reliability

| ID | หลักฐาน | ที่อยู่ | ใช้ในส่วนรายงาน | สถานะ |
|---|---|---|---|---|
| E21 | E2E / access matrix 5 role (200/401/403) | `evidence/v7/e2e-roles-*.log` (`scripts/e2e-roles.sh`) | 6 | รอผลจริง |
| E22 | Screenshot TC1 (นักศึกษา) และ TC2 (อาจารย์/เจ้าหน้าที่) บนระบบ AWS | `evidence/v7/screenshots/` | 2, 6 | รอผลจริง |
| E23 | Failure: RDS หยุด → `/health` 503 + หน้าสาธารณะใช้ cache + alarm email | `evidence/v7/failure-rds-stop-*.log` (`scripts/failure-rds-stop.sh`) + screenshot หน้าเว็บตอน DB ล่ม + อีเมล alarm | 6 | รอผลจริง |
| E24 | Failure: throttling → 429 | `evidence/v6/step/step.json` (`perf/k6/step.js`) | 6 | รอผลจริง |
| E25 | Failure: ไฟล์ทะเบียนเสียไม่ทับข้อมูลเดิม (batch failed/partial) | `evidence/v6/import-*.log` (`scripts/import-csv.sh db/sample-registrar/registrar_broken.csv db/sample-registrar/registrar_with_errors.csv`) | 6 | รอผลจริง |
| E26 | Least privilege: `app_api` ทำ DDL หรือแก้ audit log ไม่ได้ | `evidence/v7/db-admin-verify-app-role-*.json` (`scripts/db-admin.sh verify-app-role`) | 6 | รอผลจริง |
| E27 | Restore drill (RTO/RPO) | `evidence/v7/restore-drill-*.log`, `restore-drill-markers-*.json` (`scripts/restore-drill.sh`) | 6 | รอผลจริง |
| E28 | FR9 หน้า stats + ข้อมูล usage จริงจากการทดสอบ | `evidence/v7/screenshots/stats.png` | 1, 6 | รอผลจริง |
| E29 | Well-Architected review (6 pillars) | `document/v7/architecture-v7.md` §WA | 6 | รอผลจริง |

## E. Engineering และ Feedback

| ID | หลักฐาน | ที่อยู่ | ใช้ในส่วนรายงาน | สถานะ |
|---|---|---|---|---|
| E30 | Issues V4 (#67–#109) และ V5–V7 (#113–#138) บน GitHub + milestones | repo → Issues / Milestones | 7 | ✅ |
| E31 | Pull requests (V4: #110–#112, V5–V7: #139–#142) | repo → Pull requests | 7 | ✅ |
| E32 | Feedback ผู้ใช้จริงจาก V4 (ผู้ทดสอบ บทบาท วันที่ ผล สิ่งที่แก้) | `document/v4/user-testing-v4.md` §ผลการทดสอบ | 7 | **ยังไม่มีบันทึก ต้องหาบันทึกจริง** |
| E33 | การแก้ไขจาก feedback / review (V4-44 – V4-51) | `document/plan/issues-v4-v7.md` | 7 | ✅ |
| E34 | AI Usage Declaration | Final Report ส่วนที่ 7 | 7 | รอผลจริง |
