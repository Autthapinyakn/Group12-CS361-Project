# Evidence Index — กลุ่ม 12

รายการหลักฐานที่ Final Report อ้างด้วยรหัส `[Exx]` แต่ละรายการต้องลิงก์ไปที่ไฟล์หรือหน้าที่ตรวจได้จริง

**กติกา**
- ช่อง "สถานะ" เป็น ✅ ได้ก็ต่อเมื่อไฟล์ผลจริงถูก commit หรือหน้าเว็บเปิดได้แล้วเท่านั้น
- ระหว่างรอผลให้เขียน "รอผลจริง"
- **ห้ามเติมตัวเลขหรือผลที่ไม่ได้มาจากการรันจริง**

ลิงก์ของ repo: `https://github.com/Autthapinyakn/Group12-CS361-Project` (เขียนย่อเป็น `repo`)

## A. V5 — Automation

| ID | หลักฐาน | ที่อยู่ | ใช้ในส่วนรายงาน | สถานะ |
|---|---|---|---|---|
| E01 | IaC templates | `infra/data.yaml`, `infra/app.yaml` | 4 | ✅ (PR #144) |
| E02 | CI run (typecheck, tests, migrations บน Postgres, cfn-lint) | GitHub Actions ของ PR #144 (`backend` 25 s, `templates` 23 s ผ่าน) และ PR #145, #146 | 5, 7 | ✅ |
| E03 | Log deploy ครั้งแรก (มีเวลาเริ่ม/จบ และ smoke test) | `evidence/v5/deploy-20261129T212046Z.log` (TOTAL 829 s, smoke test PASS 6/6), รอบที่ fail ก่อนแก้ `deploy-20261129T211315Z.log` (PR #146), spike `evidence/v5/spike.txt`, RDS private `rds-private.txt`, `stacks.txt`, screenshots ใน `evidence/v5/screenshots/` | 2, 5 | ✅ 29 พ.ย. 2569 |
| E04 | Log teardown → rebuild จาก DB ว่าง พร้อมเวลารวม | teardown `evidence/v5/teardown-20261129T224025Z.log` + `teardown-20261129T230317Z.log` (CloudShell หลุดระหว่างรอบแรก รันต่อด้วย `--yes`; 22:40:25Z → 23:09:30Z = 1,745 s), `after-teardown.txt` (ไม่มี stack เหลือ), final snapshot `g12-data-snapshot-database-zz6ts1mqawca`; rebuild `rebuild-start.txt` + `deploy-20261129T231429Z.log` (TOTAL 797 s, smoke 6/6), `stacks-after-rebuild.txt`; รวม teardown → deploy เสร็จ 22:40:25Z → 23:27:46Z ≈ 47 นาที (รวมช่วงรอคนสั่ง ~5 นาที) | 2, 4, 5 | ✅ 29 พ.ย. 2569 |
| E05 | Migration history (`db-admin status`) | `evidence/v5/db-status-20261129T212046Z.json` และ `db-status-20261129T231429Z.json` (หลัง rebuild บน DB ว่าง: 0001–0007, historyOk, TLS), `evidence/v5/force-ssl.txt` (`rds.force_ssl = 1`) | 2, 4, 5 | ✅ |

## B. V6 — Performance & Cost

| ID | หลักฐาน | ที่อยู่ | ใช้ในส่วนรายงาน | สถานะ |
|---|---|---|---|---|
| E06 | k6 scripts + วิธีรัน | `perf/k6/`, `perf/README.md`, `scripts/perf-run.sh` | 6 | ✅ (PR #141) |
| E07 | Dataset ที่ใช้วัด (generator + จำนวนนักศึกษา/แถว) | `evidence/v6/dataset.txt`, `evidence/v6/import-20261129T234350Z.log` (1,000 คน, 36,243 แถว, 4 ไฟล์ × 250 คน, ไฟล์ละ 1.8–3.0 s, rejected 0) | 6 | ✅ 29 พ.ย. 2569 |
| E08 | Baseline: k6 summary + Logs Insights (duration, initDuration, dbMs, queries) | `evidence/v6/baseline/` (tsc 338,546 B, 512 MB, cache 0: graduation p50 32.2 ms, public p50 32.9 ms, 6 query/ตรวจการจบ, DB ≈ 90% ของเวลาใน Lambda, init 204 ms) | 4, 6 | ✅ |
| E09 | หลัง esbuild bundle | `evidence/v6/esbuild/` (188,426 B −44%, init 204 → 168 ms, latency ตอนปกติไม่ต่างเกิน noise) | 6 | ✅ |
| E10 | หลัง cache + Cache-Control | `evidence/v6/cache/` (query 6 → 3 ตรวจการจบ, 4/6 → 1 หน้าสาธารณะ, Lambda billed 15.1 → 10.1 ms, public p50 30.0 → 24.8 ms) | 4, 6 | ✅ |
| E11 | Memory sweep | `evidence/v6/mem256/`, `evidence/v6/mem1024/` (รอบแรกถูกขัดจังหวะเพราะ session หมดเวลา เก็บไว้ที่ `mem1024-interrupted/` และวัดใหม่ทั้งชุด) | 6 | ✅ |
| E12 | Cold start 20 ครั้งต่อ configuration | `evidence/v6/baseline/insights-cold-start.json`, `evidence/v6/esbuild/insights-cold-start.json` (20 ครั้งต่อ configuration) | 6 | ✅ |
| E13 | ตาราง before–after + cost model | `document/v6/architecture-v6.md` ข้อ 6 (ผลการวัด 5 ขั้น) และข้อ 7 (cost model จาก avg billed ms จริง) | 6 | ✅ 30 พ.ย. 2569 |

## C. Quality, Security, Reliability

| ID | หลักฐาน | ที่อยู่ | ใช้ในส่วนรายงาน | สถานะ |
|---|---|---|---|---|
| E14 | E2E / access matrix 5 role (200/401/403) | `evidence/v7/e2e-roles-20261129T222414Z.log` (ก่อน rebuild) และ `e2e-roles-20261129T232920Z.log` (หลัง rebuild) 14 route × 6 บทบาท failures 0 ทั้งสองรอบ ผลทุกช่องตรงกัน. หลัง restore drill 1 ธ.ค.: `e2e-roles-20261201T090655Z.log` failures 1 (advisor.b → 6609650017 ได้ 403 แทน 200) สาเหตุคือชุดข้อมูล load test ของ V6 ใช้รหัส 6609650016–17 ซ้ำกับนักศึกษาทดสอบและเปลี่ยนอาจารย์ที่ปรึกษาเป็น advisor16/17 (ไม่ใช่ปัญหาของ restore); แก้ข้อมูลโดย import แถวเดิมของ 2 คนนี้ใหม่ (`evidence/v6/import-20261201T091032Z.log` 201 applied; import ซ้ำ `import-20261201T091348Z.log` ได้ 409 duplicate) แล้ว e2e failures 0 อีก 2 รอบ | 2, 4, 5 | ✅ |
| E15 | Screenshot TC1 (นักศึกษา) และ TC2 (อาจารย์/เจ้าหน้าที่) บนระบบ AWS | `evidence/v5/screenshots/V5-student-graduation-check.png` (นักศึกษา 6609650016 → INCOMPLETE_DATA ขาดภาค 2/2568); TC2 (1 ธ.ค.): `evidence/v7/screenshots/TC2-advisor-b-advisee.png` (advisor.b เห็นเฉพาะนักศึกษาในความดูแล 3 คน, เปิด 6609650015 ได้ → ยังสรุปไม่ได้ เพราะ CS404 ได้ I), `TC2-advisor-b-not-advisee-403.png` + `-devtools.png` (advisor.b เปิด 6609650011 → "ไม่มีสิทธิ์" และ API ตอบ 403), `TC2-staff-6609650011.png` (staff เปิดคนเดียวกันได้ → ผ่านครบทุกข้อ, ข้อมูลยังเป็นชุดนำเข้า 30 พ.ย. ยืนยัน E18 อีกทาง) | 2, 4 | ✅ |
| E16 | Failure: RDS หยุด → `/health` 503 + หน้าสาธารณะใช้ cache + alarm email | `evidence/v7/failure-rds-stop-20261201T081525Z.log` + `failure-rds-stop-recovery-20261201T082318Z.log` (1 ธ.ค.): สั่งหยุด 08:15:28Z → `/health` 503 `degraded` หลัง **32 s** (API สาธารณะ 503 ด้วย) → alarm 5xx OK→ALARM 08:17:49Z (**2 นาที 21 s** หลังสั่งหยุด) → เปิด RDS 08:23:21Z → `/health` 200 ที่ 08:26:53Z (**212 s** หลังสั่งเปิด); ช่วง 503 รวม ~10 นาที 53 s ซึ่ง ~5 นาทีเป็นเวลารอกู้ด้วยมือ. `screenshots/failure-courses-stale.png`, `-503-response.png`: `courses.html` แสดงสำเนาจาก localStorage พร้อมแถบ "แสดงข้อมูลที่บันทึกไว้ล่าสุด" ขณะ `/curricula` ตอบ 503. **บันทึกตามจริง:** script หยุดที่ `start-db-instance` เพราะ RDS ยัง `stopping` (บั๊ก แก้แล้วใน script ให้รอ `stopped`) จึงเปิด RDS ด้วย script กู้แยก; ใน log กู้ คำสั่ง `wait db-instance-stopped` ไม่มีใน AWS CLI แต่สถานะตอนนั้นเป็น `stopped` แล้วจึงไม่กระทบผล. อีเมล alarm `screenshots/failure-alarm-email.png`: SNS ส่งเมื่อ alarm เข้าสถานะ ALARM 08:17:49Z | 2 | ✅ |
| E17 | Failure: throttling → 429 | `evidence/v6/step/step.json`, `step.log` (5 → 40 req/s ใน 2.5 นาที: 200 = 2,066, 429 = 558, 5xx = 0) | 2, 4, 6 | ✅ |
| E18 | Failure: ไฟล์ทะเบียนเสียไม่ทับข้อมูลเดิม (batch failed/partial) | `evidence/v6/import-20261201T073835Z.log`, `evidence/v7/e25-import-batches.json`, `evidence/v7/e25-before-*.json` / `e25-after-*.json` (1 ธ.ค. 07:38Z): `registrar_broken.csv` → 422 `failed` (ขาด 17 คอลัมน์); `registrar_with_errors.csv` → 201 `partial` รับ 41 ปฏิเสธ 3 แถว (6609650011: grade `Z`, หลักสูตรไม่มีจริง, credits `three`); ผลตรวจจบของ 6609650011 ก่อน/หลัง **ไม่เปลี่ยน** ส่วน 6609650012 ต่างแค่ `importedAt`; import ไฟล์เดิมซ้ำ → 409 duplicate (`evidence/v6/import-20261201T091348Z.log`) | 2, 4 | ✅ |
| E19 | Least privilege: `app_api` ทำ DDL หรือแก้ audit log ไม่ได้ | `evidence/v7/db-admin-verify-app-role-20261201T073550Z.json`: `connectedAs: app_api`, `allPassed: true` 8/8 (อ่าน/เขียนได้ 2 ข้อ; CREATE, DROP, ALTER, UPDATE/DELETE audit log, แก้ `schema_migrations` ถูกปฏิเสธ 6 ข้อ) | 2, 4 | ✅ |
| E20 | Restore drill (RTO/RPO) | `evidence/v7/restore-drill-20261201T084623Z.log`, `restore-drill-markers-20261201T084623Z.json`, `restore-drill-console.out`, `evidence/v5/deploy-20261201T084934Z.log` (1 ธ.ค.): marker A 08:46:25Z → snapshot `g12-drill-202612010846` (สร้าง 08:46:30Z, ใช้ 184 s) → marker B 08:49:31Z → `deploy.sh --snapshot` แทน RDS ด้วยตัวที่กู้จาก snapshot (data stack 793 s, app stack 54 s, migration `alreadyApplied: 7`, `historyOk: true`) → smoke 6/6. **RTO = 875 s (14 นาที 35 s)** จากเริ่ม restore จน smoke ผ่าน; **RPO:** marker A อยู่ (1), marker B หาย (0) = ข้อมูลที่เขียนหลัง snapshot หายตามคาด. หลัง restore: e2e 14 route × 6 บทบาท failures 0 (`evidence/v7/e2e-roles-20261201T091038Z.log` และหลัง deploy esbuild กลับ `e2e-roles-20261201T091354Z.log`); deploy กลับเป็น esbuild 512 MB cache 300 s (`evidence/v5/deploy-20261201T091209Z.log`, data stack "No changes") | 2, 5 | ✅ |
| E21 | FR9 หน้า stats + ข้อมูล usage จริงจากการทดสอบ | `evidence/v7/screenshots/stats.png`, `stats-2.png` (coordinator, 30 วัน, 1 ธ.ค. 15:09 น.): ตรวจจบ 25,229, เปิดแผน 11,291, เปิดเงื่อนไข 13,513, ค้น Q&A 7, ส่งคำถาม 1; คำค้นยอดนิยม "หน่วยกิต" 6 ครั้ง. **ข้อจำกัด:** 30 พ.ย. = 50,030 event ส่วนใหญ่มาจาก k6 ของ V6 (บทบาท "เจ้าหน้าที่" 20,162 คือ token staff ของ k6); การใช้งานจากคนจริงคือ 1 ธ.ค. = 11 event | 2 | ✅ (ระบุข้อจำกัด) |
| E22 | Well-Architected review (6 pillars) | `document/v7/architecture-v7.md` ข้อ 6 (6 pillars, trade-off, Strongest Pillar) | 2 | ✅ |

## D. Engineering และ Feedback

| ID | หลักฐาน | ที่อยู่ | ใช้ในส่วนรายงาน | สถานะ |
|---|---|---|---|---|
| E23 | Issues V4 (#67–#109) และ V5–V7 (#113–#138) บน GitHub + milestones | repo → Issues / Milestones | 7 | ✅ |
| E24 | Pull requests ทุกเวอร์ชัน | repo → Pull requests (V4: #110–#112, V5–V7: #144 โค้ด, #145 และ #146 แก้ deploy.sh, #147 แก้ failure test, #148 ป้องกันข้อมูลทดสอบชนกัน + redact evidence; #139–#143 ปิดแล้ว) | 7 | ✅ |
| E25 | Feedback ผู้ใช้จริง (ผู้ทดสอบ บทบาท วันที่ ผล สิ่งที่แก้) | `document/v4/user-testing-v4.md` §6 + บันทึกต้นฉบับ `evidence/user-testing/` (เวลาจากนาฬิกาจับเวลา + โน้ต `user-testing.pdf`, แชตส่งบัญชีและภาพหน้าจอระหว่างทดสอบ `user-testing-1..3.png`): P1 นักศึกษา 1 ธ.ค. 2569 บนระบบ V7, 3 งานสำเร็จ (14.59 s / 26.54 s / 14.04 s; งานที่ 2 รอบแรกโหลดไม่สำเร็จเพราะ Learner Lab ถูก End อยู่), feedback 3 ข้อ (ผลตรวจไม่มีชื่อวิชาและเกรดตัวเลข, แบนเนอร์ทำให้นึกว่าข้อมูลไม่ real time, FAQ ไม่มีหมวด) ยังไม่แก้ → future work | 7 | ✅ 1 คน |
| E26 | ปิดระบบ V4 ที่สร้างด้วยมือ (#136) | `evidence/v7/decommission-v4-before-20261201T094241Z.txt` (รายการก่อนลบ), `decommission-v4-20261201T094804Z.log`, `decommission-v4-sg-retry.log`, `decommission-v4-sg-manual.log` (1 ธ.ค.): ลบ API 2 ตัว (V4 `aekfus24ab` + ก่อน V4 `s98zfaauq3`), Lambda `cs361-api`, RDS `cs361-db` ที่เป็น public (final snapshot `cs361-db-v4-final-20261201` available), Cognito pool V4, alarm 6 + SNS 1, log group 4, SG 4 ตัว; bucket `cs361-group12` เหลือหน้า redirect ไประบบใหม่. **ทำมือ:** SG `cs361-lambda-sg` ลบไม่ได้แม้ ENI ของ Lambda เป็น `available` ตั้งแต่ 10:09Z จึงลบ ENI 2 ตัวและ SG ใน EC2 console 10:21Z. ระบบใหม่ไม่ได้รับผลกระทบ | 5 | ✅ |
