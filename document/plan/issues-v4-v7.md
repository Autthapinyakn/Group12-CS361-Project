# Issues V4–V7

กลุ่ม 12 · CS361 Cloud-based Software Architecting · ระบบข้อมูลหลักสูตรและตรวจสอบการสำเร็จการศึกษา

ไฟล์นี้คือ backlog ของ issue V4–V7 ทุก issue มีบน GitHub ด้วย (repo `Autthapinyakn/Group12-CS361-Project`)

- **V4:** หัวข้อแต่ละข้อมีลิงก์ไปยัง issue #67–#109 ส่วน V4-44 – V4-51 (การแก้จาก review) ไม่ได้สร้างบน GitHub
- **V5–V7:** ใช้รหัสภายใน (#113 …) จนกว่าจะสร้างบน GitHub แล้วค่อยแปลงเป็น `#เลข`

**รูปแบบ issue**
- **ชื่อ issue:** `[V5][Infra] <งาน>` tag ของส่วนประกอบมี `Infra`, `Database`, `Backend`, `Frontend`, `Testing`, `Docs`
- **ทุก issue มี:** ความสำคัญ (MUST/SHOULD), **รายละเอียด** (ทำอะไร ทำไม), **issue ที่เกี่ยวข้อง** และ **Definition of Done**
- **ลำดับ:** ในแต่ละเวอร์ชันเรียงตาม dependency
- **GitHub:**
  - ใช้ label ความสำคัญ `1`–`5` (5 = งานพื้นฐานที่งานอื่นรอ)
  - milestone ตามเวอร์ชัน
  - project "@CS361 Project" เพิ่ม issue ให้อัตโนมัติ
  - issue ปิดเมื่องาน push แล้วเท่านั้น

## กำหนดส่ง

| Milestone | วันที่ | สิ่งที่ต้องเสร็จ |
|---|---|---|
| V4 | 2 พ.ย. 2569 | ส่งแล้ว (PR #110–#112) |
| V5, V6 | เดิม 9 และ 16 พ.ย. 2569 | **ยังไม่ได้ส่ง** ส่งรวมใน Final |
| **Final (V5–V7)** | **3 ธ.ค. 2569 23:59 น.** | Final Report + repo + ระบบที่ใช้งานได้ + Evidence Index |
| Final Presentation | 4 ธ.ค. 2569 09:00–12:00 น. | Well-Architected Evidence Hunt |

## ความสำคัญและ cut-line

- **MUST:** ถ้าไม่มีก็ไม่ผ่าน requirement ของเวอร์ชันนั้น
- **SHOULD:** ทำถ้ามีเวลา
- issue MUST บางข้อมีรายการ DoD ที่ระบุ *(SHOULD)* ปิดได้โดยไม่ทำรายการนั้นถ้าจดสิ่งที่ค้างไว้
- **กติกาขอบเขต:** โค้ดที่ส่งในแต่ละเวอร์ชันต้องไม่เกินขอบเขตของเวอร์ชันนั้น

## Issue V3 ที่ถูกแทนที่ด้วย V4

| GitHub issue | แทนที่ด้วย | หมายเหตุ |
|---|---|---|
| #42 API: Login / Register / Refresh token | #69, #80, #92 | Cognito Hosted UI + PKCE จัดการ sign-in และ refresh token ปิด self-registration ให้ admin สร้างบัญชีผู้ทดสอบ |
| #43 API: check a student's own graduation status | #83, #93 | กลายเป็น `GET /graduation/me` (requirement จริงคือ FR4) |
| #44 Implement GET /students scoped by role | #83, #94 | กลายเป็น `GET /graduation/students` จับคู่ advisee ด้วย `advisor_email` |
| #45 Input validation on every endpoint | #79 | ครอบคลุมใน HTTP layer |
| #46 IAM least-privilege review for Lambda | #88, #131 | มีแค่ `LabRole` บันทึกช่องว่างและ control ชดเชย |
| #48 Connect API Gateway with Cognito Authorizer | #89 | ใช้ JWT authorizer ของ HTTP API |
| #49 Test: each role can only access permitted endpoints | #103 | — |
| #50 Test: unauthorized requests are correctly rejected | #103 | — |

## Requirement traceability

| Requirement | Issues |
|---|---|
| FR1: ดูและค้นหาหลักสูตร แผน รายวิชา วิชาบังคับก่อน เงื่อนไขการจบ | #75, #84, #95, #100, #99, #124 |
| FR2: ถามคำถามและได้คำตอบหรือข้อมูลที่เกี่ยวข้อง | #77, #87, #97 |
| FR3: เข้าสู่ระบบและสิทธิ์ตามบทบาท | #69, #80, #89, #92, #101, #103, #133 |
| FR4: นักศึกษาตรวจสถานะการจบจากข้อมูลทะเบียน | #75, #81, #82, #83, #93, #124 |
| FR5: อาจารย์และเจ้าหน้าที่ตรวจนักศึกษาในความรับผิดชอบ | #81, #83, #94 |
| FR6: รับและนำเข้าข้อมูลทะเบียน | #76, #82, #98, #134 |
| FR7: ผู้ดูแลหลักสูตรเพิ่มและแก้ไขข้อมูล | #85, #96 |
| FR8: ประวัติการแก้ไข | #73, #86, #96, #131 |
| FR9: สถิติการใช้งาน | #128, #129, #130 |
| TC1/TC2 | #76, #81, #93, #94, #104, #106, #133, #138 |
| V5 Automation | #113 – #120 |
| V6 Performance & Cost | #121 – #127 |

---

# V4 — Graduation Verification & External Data (due 2 Nov 2026)

| ID | Title | Priority | Depends on |
|---|---|---|---|
| [#67](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/67) | [V4][Infra] Smoke-test Learner Lab services and inventory existing resources | MUST | — |
| [#68](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/68) | [V4][Infra] Serve the frontend over HTTPS from the S3 REST endpoint | MUST | #67 |
| [#69](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/69) | [V4][Infra] Cognito user pool: four groups, Hosted UI client with PKCE, tester accounts | MUST | #67, #68 |
| [#70](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/70) | [V4][Infra] RDS PostgreSQL: network access, TLS, backups and PITR | MUST | #67 |
| [#71](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/71) | [V4][Docs] Architecture V4 with ADRs | MUST | #67 |
| [#72](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/72) | [V4][Docs] ER diagram V1–V7 | MUST | #71 |
| [#73](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/73) | [V4][Database] Migration V4: registrar data, requirements, Q&A, audit | MUST | #72 |
| [#74](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/74) | [V4][Database] Fix the V3 seed: missing TU107 and AND/OR prerequisites | MUST | — |
| [#75](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/75) | [V4][Database] Seed graduation requirements for applied-cs and cis-cs from the 2566 curriculum | MUST | #73, #74 |
| [#76](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/76) | [V4][Database] Synthetic registrar CSV files for TC1 and TC2 | MUST | #75 |
| [#77](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/77) | [V4][Database] FAQ seed from the curriculum document | MUST | #73 |
| [#78](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/78) | [V4][Backend] Restructure the backend and its production build | MUST | — |
| [#79](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/79) | [V4][Backend] HTTP layer: health check, CORS allow-list, input validation, error model | MUST | #78 |
| [#80](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/80) | [V4][Backend] Authorization from Cognito JWT claims | MUST | #79 |
| [#81](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/81) | [V4][Backend] Graduation audit engine with 3-state verdict and checklist | MUST | #75, #78 |
| [#82](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/82) | [V4][Backend] Registrar CSV import with batch history | MUST | #73, #80 |
| [#83](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/83) | [V4][Backend] Graduation endpoints: own, advisees, any student | MUST | #80, #81, #82 |
| [#84](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/84) | [V4][Backend] Public graduation requirements endpoint | MUST | #75, #79 |
| [#85](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/85) | [V4][Backend] Curriculum edit endpoints with optimistic locking | MUST (409 is SHOULD) | #73, #80 |
| [#86](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/86) | [V4][Backend] Curriculum change history endpoint | MUST | #73, #80 |
| [#87](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/87) | [V4][Backend] Q&A search and question submission | MUST | #77, #79 |
| [#88](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/88) | [V4][Infra] Lambda in the VPC: LabRole, environment, security groups | MUST | #70, #78 |
| [#89](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/89) | [V4][Infra] HTTP API routes, JWT authorizer, throttling, CORS | MUST | #69, #88 |
| [#90](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/90) | [V4][Infra] CloudWatch alarms with SNS email | SHOULD | #88, #89 |
| [#91](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/91) | [V4][Frontend] Design system and shared layout | MUST | — |
| [#92](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/92) | [V4][Frontend] Shared client modules: config, API client, auth, audit renderer | MUST (retry/fallback is SHOULD) | #69, #91 |
| [#93](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/93) | [V4][Frontend] Student graduation page on registrar data | MUST | #83, #92 |
| [#94](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/94) | [V4][Frontend] Instructor and staff graduation status page | MUST | #83, #92 |
| [#95](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/95) | [V4][Frontend] Public graduation requirements on the program page | MUST | #84, #92 |
| [#96](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/96) | [V4][Frontend] Curriculum editor with change history | MUST | #85, #86, #92 |
| [#97](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/97) | [V4][Frontend] Q&A page | MUST | #87, #92 |
| [#98](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/98) | [V4][Frontend] Registrar import page | MUST | #82, #92 |
| [#99](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/99) | [V4][Frontend] Home page with role-based entry points | SHOULD | #92 |
| [#100](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/100) | [V4][Frontend] Fix the course search page | MUST | #92 |
| [#101](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/101) | [V4][Frontend] Role-based sign-in redirect; restyle the about and login pages | MUST | #92 |
| [#102](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/102) | [V4][Testing] Unit tests: graduation engine, CSV parser, role parsing | MUST | #80, #81, #82 |
| [#103](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/103) | [V4][Testing] Role access matrix and unauthorized-request tests | MUST | #83 – #89 |
| [#104](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/104) | [V4][Testing] Failure tests: bad registrar file, missing terms, database stopped | MUST | #93, #94, #98 |
| [#105](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/105) | [V4][Testing] k6 baseline load test | SHOULD | #89 |
| [#106](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/106) | [V4][Testing] User testing of TC1 and TC2 with at least 3 real users | MUST | #93, #94 |
| [#107](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/107) | [V4][Docs] Code review V4 | MUST | #78 – #101 |
| [#108](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/108) | [V4][Docs] Learner Lab deploy guide and local testing guide | MUST | #68 – #90 |
| [#109](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/109) | [V4][Docs] README update | MUST | #108 |
| V4-44 | [V4][Frontend] Header: room for the logo, one-line centred navigation, shorter footer | MUST | #91 |
| V4-45 | [V4][Frontend] Side navigation on every page | MUST | #91 |
| V4-46 | [V4][Frontend] Course detail dialog: details smaller than the course name | SHOULD | #100 |
| V4-47 | [V4][Frontend] Program page: curriculum label, study plan by year, requirement course list | MUST | #95 |
| V4-48 | [V4][Database] Remove the cnc sample student (6809650019) from the registrar test data | SHOULD | #76 |
| V4-49 | [V4][Frontend] Curriculum editor: added courses not visible in the plan table; history cluttered by seed rows | MUST | #86, #96 |
| V4-50 | [V4][Frontend] Registrar import: column list overflows the format panel | SHOULD | #98 |
| V4-51 | [V4][Frontend] Readability pass: type scale and font weights | SHOULD | #91 |

### [#67](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/67) · [V4][Infra] Smoke-test Learner Lab services and inventory existing resources

**Priority:** MUST

**Description**
The V4 design relies on services nobody has yet tried in our Learner Lab account: the Cognito Hosted UI with groups, the HTTP API JWT authorizer, and a Lambda inside the VPC. We also do not know exactly what V3 left running. The first lab session proves each service works under `LabRole` and records what already exists, so it can be reused rather than recreated. If a service fails here, the design changes; each V4 ADR names a fallback. That is why this issue comes first.

**Related issues**
- Blocks #68, #69, #70, #71, #88 and #89.
- Its findings go into the "Learner Lab facts" section of #108.

**Definition of Done**
- [ ] Inventory recorded as "Step 0" of the deploy guide, with each item marked reuse, replace or delete:
  - API Gateway: API type and stages.
  - Lambda: functions and runtimes.
  - RDS: instance class, engine version, public access, backup settings.
  - Cognito user pools.
  - S3 buckets.
- [ ] Cognito: a throwaway user pool with one group and a Hosted UI domain is created without SMS or MFA. A test user signs in through the Hosted UI using PKCE, and an authorization code reaches an HTTPS callback.
- [ ] The ID token from that pool contains `email`, `email_verified` and `cognito:groups`.
- [ ] An HTTP API with a JWT authorizer for that pool returns 401 without a token and 200 with a valid one.
- [ ] A Lambda attached to the VPC (LabRole, VPC subnets, its own security group) connects to RDS over TLS and returns the result of `SELECT 1`.
- [ ] After **End Lab**, the following is recorded for the cost plan:
  - whether the API still answers `GET /health`;
  - whether RDS keeps running.
- [ ] Credit balance and spend recorded with the date. Spend can lag by up to 8 hours.
- [ ] Each failed check is written up with the fallback chosen. Example: a REST API with a Cognito authorizer if the HTTP API JWT authorizer fails.

### [#68](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/68) · [V4][Infra] Serve the frontend over HTTPS from the S3 REST endpoint

**Priority:** MUST

**Description**
The V3 site uses the S3 website endpoint, which only speaks HTTP. That blocks two things:
- The Cognito Hosted UI requires an HTTPS callback; only `localhost` is exempt.
- Browsers expose `crypto.subtle`, which PKCE needs, only in a secure context.

CloudFront is not available in Learner Lab, so the same bucket is served through the S3 REST endpoint instead: `https://<bucket>.s3.us-east-1.amazonaws.com/<page>.html`.

Trade-offs, accepted in the V4 ADRs:
- No index document, so every link must name its file.
- No edge cache.
- No custom response headers.
- The bucket must allow public reads of site objects.

**Related issues**
- Depends on #67.
- Blocks #69 (the callback URL) and the deployment of every frontend issue.

**Definition of Done**
- [ ] The bucket name contains no dots, because a dotted name breaks the `*.s3.amazonaws.com` TLS certificate.
- [ ] The bucket policy allows public `s3:GetObject` on site objects only (no list, no write). The Block Public Access change is the smallest one that works, and it is documented.
- [ ] `https://<bucket>.s3.us-east-1.amazonaws.com/login.html` loads over HTTPS with no mixed-content warnings. In the console, `window.isSecureContext === true` and `crypto.subtle` is defined.
- [ ] HTML, CSS, JS and images are served with the correct `Content-Type` (checked in DevTools → Network).
- [ ] Every internal link points to an explicit `*.html` file.
- [ ] The HTTPS site URL is recorded in #108 and used as the Cognito callback in #69.
- [ ] The old HTTP website endpoint is turned off, or documented as unused.

### [#69](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/69) · [V4][Infra] Cognito user pool: four groups, Hosted UI client with PKCE, tester accounts

**Priority:** MUST

**Description**
Reuse the V3 user pool if #67 shows it fits, otherwise recreate it.

- **Groups:** `student`, `instructor`, `staff`, `coordinator`. `staff` is new; V3 had no staff role.
- **App client:**
  - public client, with no secret;
  - authorization code grant with PKCE;
  - scopes `openid email profile`;
  - callback and sign-out URLs: the HTTPS site from #68 and the localhost dev URL.
- **Accounts:**
  - Self sign-up is off, and an admin creates accounts.
  - A user is identified by their verified email, which is matched to the registrar roster (`students.email` and `students.advisor_email`).
- **No SMS and no MFA:** in Learner Lab, enabling them makes Cognito try to create an IAM role.

The login, register and refresh endpoints proposed in #42 are not needed. The Hosted UI handles sign-in, and the browser refreshes tokens against the Cognito token endpoint.

**Related issues**
- Depends on #67 and #68.
- Blocks #89 and #92.
- Supersedes #42 (with #80 and #92). #47 (V3 pool, closed) is related.

**Definition of Done**
- [ ] The groups `student`, `instructor`, `staff` and `coordinator` exist, with exactly these lowercase names.
- [ ] The app client:
  - has no secret;
  - allows only the authorization code grant;
  - lists only the S3 HTTPS URL and `http://localhost:<port>` as callback and sign-out URLs.
- [ ] Self sign-up is disabled, MFA is off, and email is a required, verified attribute.
- [ ] One test account exists per role, plus one account in two groups (for example `coordinator` + `instructor`). Each account signs in through the Hosted UI, and its decoded ID token shows the expected `cognito:groups`.
- [ ] Accounts for the #106 testers use the testers' own email addresses. The same emails are placed into a local, gitignored copy of the #76 roster as `email` or `advisor_email`. Real emails are never committed.
- [ ] The user pool ID, app client ID, Hosted UI domain and region are recorded for `frontend/config.js` and for the API authorizer (#89).
- [ ] #42 is closed with a comment pointing here.

### [#70](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/70) · [V4][Infra] RDS PostgreSQL: network access, TLS, backups and PITR

**Priority:** MUST

**Description**
In V4, RDS stays publicly accessible because DBeaver is used all week to load requirement mappings and test data. To compensate, it is locked down:
- The security group admits only the Lambda security group and the developer's IP address.
- TLS is enforced.
- Automated backups are on, which also enables point-in-time recovery (PITR).
- A weekly `pg_dump` is kept outside AWS, because running out of credit wipes the whole account.

The instance stays single-AZ, because Learner Lab does not support Multi-AZ. V5 makes RDS private (#114).

**Related issues**
- Depends on #67.
- Blocks #88.
- Superseded in V5 by #114.

**Definition of Done**
- [ ] Inbound security group rules allow TCP 5432 only from the Lambda security group and one developer `/32`. There is no `0.0.0.0/0` rule.
- [ ] TLS is enforced:
  - `rds.force_ssl = 1` is set in a custom parameter group;
  - a non-TLS `psql` connection is refused;
  - the Lambda connects using the RDS CA bundle with `rejectUnauthorized: true`.
- [ ] Automated backups are on with 7-day retention, and the latest restorable time shows in the console.
- [ ] A `pg_dump -Fc` has been taken and stored outside the AWS account, and the steps are in #108.
- [ ] Instance class is micro or small, single-AZ, with Enhanced Monitoring off and storage autoscaling capped.
- [ ] The master password lives only in the Lambda environment (encrypted at rest) and the developer's password manager. It is never committed.
- [ ] RTO and RPO targets are stated:
  - RPO within the account: about 5 minutes (PITR).
  - RPO after an account wipe: up to 7 days (the weekly dump).
- [ ] The stop/start procedure is documented, including that a stopped instance restarts by itself after 7 days.

### [#71](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/71) · [V4][Docs] Architecture V4 with ADRs

**Priority:** MUST

**Description**
Write `document/v4/architecture-v4.md` before the code, because it fixes the decisions the implementation follows. It contains:
- the architecture diagram;
- component descriptions;
- the main data flows;
- the Learner Lab constraints;
- a cost estimate;
- the twelve ADRs agreed in the plan, each with alternatives and trade-offs.

**Related issues**
- Depends on #67.
- Blocks #72.
- V5–V7 architecture docs (V5-10, V6-09, #138) build on it.

**Definition of Done**
- [ ] The Mermaid diagram renders on GitHub.
- [ ] Each ADR has context, the decision, at least two alternatives, the trade-offs and the consequences. There are twelve ADRs:
  1. HTTPS on S3 without CloudFront
  2. Batch CSV registrar exchange
  3. Verdicts from the last imported snapshot, with 3 states and `dataStatus`
  4. HTTP API with a JWT authorizer
  5. One Lambda with an internal router
  6. RDS access in V4
  7. No Multi-AZ
  8. DB password handling
  9. Identity by verified email
  10. Q&A without an LLM
  11. Audit through triggers, plus optimistic locking
  12. Client-side availability
- [ ] Data flows are documented for sign-in, TC1, TC2, registrar import, and a curriculum edit with its audit row.
- [ ] Learner Lab constraints and a monthly cost estimate are included.
- [ ] Each component in the diagram maps to at least one issue in this file.

### [#72](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/72) · [V4][Docs] ER diagram V1–V7

**Priority:** MUST

**Description**
One Mermaid ER diagram shows the schema's growth from V1 to V7, so each version's data changes can be explained. V1 had no database. V2 added the curriculum tables, V3 added users and the edit log, and V4 adds students, registrar records, requirements and Q&A. The planned tables are `schema_migrations` (V5), `graduation_results` (V6) and `usage_events` (V7).

**Related issues**
- Depends on #71.
- Blocks #73.
- Later updated by V5-10, V6-09 and #138.

**Definition of Done**
- [ ] `document/er/er-diagram-v1-v7.mmd` and `document/er/er-diagram.md` exist.
- [ ] Every entity is labelled with the version that added it, and V4 column changes to older tables are marked.
- [ ] Table and column names match `db/migration_v4.sql` exactly. This is checked again after #73 merges.
- [ ] The planned V5–V7 tables are shown and marked as planned.
- [ ] The diagram renders on GitHub.

### [#73](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/73) · [V4][Database] Migration V4: registrar data, requirements, Q&A, audit

**Priority:** MUST

**Description**
`db/migration_v4.sql` runs after `schema_v3.sql` and `seed_curricula.sql`. It is idempotent and runs as one transaction. It adds:
- **Curriculum-level graduation rules:** `min_total_credits`, `min_gpax`, `max_regular_semesters`, `requirements_source`.
- **Optimistic locking:** `version` and `updated_at` columns.
- **Users:** a role `CHECK` that includes `staff`, and a unique lower-cased email. #52's Definition of Done required the role check, but it never existed.
- **Registrar tables:** `registrar_import_batches`, `students` keyed by `student_code`, and `student_course_records`. V3 keyed students by `user_id`, so registrar data could not exist before a student had signed in; the V3 table is kept as `students_v3_legacy`.
- **Requirement tree:** `grad_requirement_categories` and `grad_requirement_courses`, where one course may sit in several categories.
- **Q&A tables:** `faq_entries` and `questions`.
- **Audit:** triggers on the seven curriculum tables write to `curriculum_edit_log`, now append-only. The actor comes from `set_config('app.actor_*')`.

A `docker-compose.yml` provides a local Postgres for development.

**Related issues**
- Depends on #72.
- Blocks #75, #77, #82, #85 and #86.
- Fixes the gap in #52 (closed).

**Definition of Done**
- [ ] The migration runs without error on a fresh local Postgres (`docker compose up -d db`) after `schema_v3.sql` and `seed_curricula.sql`. A second run is a no-op.
- [ ] The migration runs on the RDS instance, and the existing V2/V3 endpoints return the same data as before.
- [ ] Inserting `users.role = 'admin'` fails the `CHECK` constraint; `'staff'` succeeds.
- [ ] A course record with grade `X` or semester `4` is rejected.
- [ ] `UPDATE`, `DELETE` and `TRUNCATE` on `curriculum_edit_log` all raise an error, even for the master user.
- [ ] Audit rows record their source:
  - editing a course in DBeaver writes a log row with `source = 'db'`;
  - the same edit inside a transaction that set `app.actor_email` writes `source = 'api'` and that email.
- [ ] An update that changes only `version` or `updated_at` writes no log row.
- [ ] `schema_v3.sql` is left unchanged as history.

### [#74](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/74) · [V4][Database] Fix the V3 seed: missing TU107 and AND/OR prerequisites

**Priority:** MUST

**Description**
Two V3 seed bugs would make the graduation check wrong:
- `TU107` appears in the study plan, but it was never inserted into `courses`.
- `import_workbook_edit.py` stores "and" prerequisite conditions as "or".

The fix goes into the script, and `seed_curricula.sql` is regenerated from it rather than edited by hand.

**Related issues**
- Blocks #75.

**Definition of Done**
- [ ] `TU107` exists in `courses` and appears in every plan that lists it.
- [ ] Prerequisites are stored correctly:
  - workbook "and" conditions are stored and returned as all-required;
  - "or" conditions are returned as alternatives;
  - at least 5 courses are spot-checked against the curriculum document, and the PR lists them.
- [ ] `seed_curricula.sql` is regenerated by the script and applies cleanly on a fresh database.
- [ ] Course codes match the official curriculum document. Spot checks are listed in the PR.

### [#75](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/75) · [V4][Database] Seed graduation requirements for applied-cs and cis-cs from the 2566 curriculum

**Priority:** MUST

**Description**
Write `db/seed_v4_requirements.sql` from the official B.Sc. Computer Science curriculum document (TQF2, revised 2566, in `document/context/`). Course lists come from pages 16–28 and 107. Category numbers follow the registrar audit layout in `document/xlsx/grad req.xlsx`, which is the layout the graduation page shows.

Key points:
- **One course can sit in several categories.** That is why category 2.1 needs 48 credits even though its children add up to 54: some courses count as both core and field-specific.
- **Curriculum-level rules:**
  - at least 123 credits;
  - GPAX of at least 2.00;
  - at most 16 regular semesters;
  - no outstanding debt;
  - normal student status.
- **Grade rules** are stored in `rule` JSONB:
  - CS101, CS102 and CS111 each need C or better;
  - the average of the eight 2.1.1 courses must be at least 2.00.
- **Category 2.1.3** depends on the student's plan: project (CS303 + CS403) or co-op (CS304 + CS404).
- **Free electives (category 3)** are a catch-all.
- **Minors (4.x)** are optional and only show progress.
- **`cnc`** (2568 curriculum) is not in this document, so it gets no requirement rows.

**Related issues**
- Depends on #73 and #74.
- Blocks #76, #81 and #84.
- Supports FR1 and FR4.

**Definition of Done**
- [ ] For both majors, the category tree has these codes with their minimum credits:
  - general education: 1, 1.1–1.5 and 1.4.1;
  - specific courses: 2, 2.1, 2.1.1, 2.1.2, 2.1.3 (2.1.3.1 and 2.1.3.2 by plan), 2.2 and 2.3;
  - free electives: 3;
  - minors: 4.x.
- [ ] Course mappings include the differences between the majors:
  - 2.1.2: CS233 for applied-cs, CS221 for cis-cs;
  - 2.2: a different course list for each major;
  - minors: their per-major variants.
- [ ] For both majors, `curricula` has `min_total_credits = 123`, `min_gpax = 2.00` and `max_regular_semesters = 16`, and `requirements_source` names the document and its pages.
- [ ] Running the seed twice creates no duplicate rows.
- [ ] A query listing the courses mapped to more than one category returns the expected overlap, and the PR shows its output.
- [ ] Every mapped course code exists in `courses`; an orphan query returns zero rows.
- [ ] `cnc` has no requirement rows, and the seed header says why.

### [#76](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/76) · [V4][Database] Synthetic registrar CSV files for TC1 and TC2

**Priority:** MUST

**Description**
No real registrar data or API is available, so prepare synthetic registrar files in the format #82 accepts. They cover every verdict path, for both majors:
- eligible;
- one category short of credits;
- CS101, CS102 or CS111 below C;
- core 8-course average below 2.00;
- an I or IP grade still pending;
- missing terms;
- no course records at all;
- `cnc`, which has no requirements;
- outstanding debt;
- more than 16 regular semesters.

They also include an advisor with at least two advisees, and a student who belongs to another advisor (for the 403 tests). Real tester emails are never committed; a gitignored local copy replaces the placeholder emails before upload.

**Related issues**
- Depends on #75.
- Used by #82, #102, #104 and #106.
- Supports TC1 and TC2.

**Definition of Done**
- [ ] The files live in `db/sample-registrar/`. A README lists each student code with the case it covers, its expected verdict and the checks expected to fail.
- [ ] Every case above exists for at least one major, and the eligible case exists for both.
- [ ] The file format is documented (columns, UTF-8, header row, as-of term), and the importer accepts the normal files with zero row errors.
- [ ] At least one malformed file is included for #104: a bad header, an invalid grade or duplicate rows.
- [ ] No real personal data appears. Placeholder emails use the reserved `example.com` domain.
- [ ] The README's expected verdicts match the engine's output (checked in #102).

### [#77](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/77) · [V4][Database] FAQ seed from the curriculum document

**Priority:** MUST

**Description**
FR2 is met without an LLM: the system matches the question against a curated FAQ and returns related courses. `db/seed_v4_faq.sql` holds the FAQ entries. They answer common questions drawn from the curriculum document:
- graduation criteria;
- maximum study duration;
- minors;
- project plan versus co-op plan;
- prerequisites;
- free electives;
- GPAX;
- how to check one's own graduation status.

Answers and keywords are in Thai, the UI language; SQL comments are in English. Keywords are matched as substrings, because Thai does not separate words with spaces.

**Related issues**
- Depends on #73.
- Blocks #87.
- #131 adds FAQ management.

**Definition of Done**
- [ ] At least 15 published entries cover the topics above. Each has keywords and a `link_url` pointing to an existing page.
- [ ] Every answer that states a rule cites the section of the curriculum document it comes from.
- [ ] For each topic, five likely phrasings (listed in the PR) return the right entry first through `GET /qa/search` (#87).
- [ ] Running the seed twice creates no duplicates.

### [#78](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/78) · [V4][Backend] Restructure the backend and its production build

**Priority:** MUST

**Description**
The V3 backend is a set of flat files, with compiled `.js` committed next to the `.ts` sources. Its `lambda.zip` is 11 MB because it bundles `typescript` and `tsc.exe`. The restructure:
- moves code into `backend/src/` (`lib/`, `domain/`, `providers/`, `functions/api.ts`);
- builds with `tsc` into `backend/dist/`;
- packages production dependencies only.

The uncommitted fixes in `postgresCourseProvider.ts` are kept: RDS CA verification and the pool limit. A local `dev/server.ts` emulates HTTP API events, with claims taken from dev tokens; it is not packaged. esbuild is deliberately left for V6, so V6 has a before/after comparison.

**Related issues**
- Blocks #79, #81 and #88.
- The package size recorded here is the V6 baseline (#123).

**Definition of Done**
- [ ] `npm ci`, then `npm run typecheck`, `npm run build`, `npm test` and `npm run package` all succeed on a clean checkout.
- [ ] The zip contains `dist/` and production `node_modules` only: no `typescript`, no `.ts` sources, no `tsc` binary. Its size is recorded.
- [ ] Compiled `.js` files are no longer committed. `.gitignore` covers `backend/dist/`, `*.zip` and `install.cmd`.
- [ ] The RDS CA check (`rejectUnauthorized: true`) and the pool size `max: 1` survive the move.
- [ ] `npm run dev` serves every route locally against Docker Postgres, with the role chosen through a dev token. The dev server is not in the zip.
- [ ] The existing routes return the same JSON as before: `/courses`, `/courses/{id}`, `/curricula`, `/curriculum/{curriculumId}` and `/curriculum/{curriculumId}/electives`.

### [#79](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/79) · [V4][Backend] HTTP layer: health check, CORS allow-list, input validation, error model

**Priority:** MUST

**Description**
One module covers every route's HTTP concerns:
- building responses;
- CORS, with origins taken from the `ALLOWED_ORIGINS` environment variable instead of `*`;
- a JSON error model, `{ "error": { "code", "message", "details" } }`;
- one mapping from errors to status codes: 400, 401, 403, 404, 409, 413, 503 and 500;
- validation helpers used by every route that accepts input.

`GET /health` reports whether the API and the database are reachable, without exposing secrets. The router dispatches on `event.routeKey`.

**Related issues**
- Depends on #78.
- Blocks #80, #84 and #87.
- Supersedes #45.

**Definition of Done**
- [ ] Every route that takes path, query or body input validates it. Malformed input returns 400 with field-level details, never a 500 or a stack trace. Tested per route in #103 and #104.
- [ ] All SQL is parameterised: a grep finds no SQL string built from user input.
- [ ] CORS echoes only origins listed in `ALLOWED_ORIGINS`; any other origin gets no `Access-Control-Allow-Origin` header.
- [ ] When the database is unreachable, data routes return 503 with a stable error code before the Lambda times out, and `GET /health` reports `"db": "down"`.
- [ ] An unknown route returns a 404 JSON error.
- [ ] Error logs include a request ID, but no tokens or personal data.
- [ ] #45 is closed with a comment pointing here.

### [#80](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/80) · [V4][Backend] Authorization from Cognito JWT claims

**Priority:** MUST

**Description**
The HTTP API JWT authorizer checks a token's signature, issuer, audience and expiry, but not its groups. So the Lambda:
- reads `requestContext.authorizer.jwt.claims`;
- parses `cognito:groups`, which can arrive as an array or as a string such as `[student instructor]`;
- maps groups to roles: `student`, `instructor`, `staff` and `coordinator`, plus `guest` when there is no token;
- grants the union of permissions when a user is in several groups;
- identifies the user by verified email.

One module holds all of the role checks. `GET /me` returns the caller's identity and how it links to registrar data.

**Related issues**
- Depends on #79.
- Blocks #82, #83, #85 and #86.
- Supersedes #42 (server side, with #69 and #92).

**Definition of Done**
- [ ] Group parsing handles a missing claim, an array, a space-separated string, a bracketed string, and unknown groups (which are ignored). Unit-tested in #102.
- [ ] A user in several groups gets the union of their permissions. Example: `coordinator` + `instructor` can edit curricula and see their advisees.
- [ ] A token whose `email_verified` is not `true` gets 403 on every protected route.
- [ ] A protected route reached without authorizer claims returns 401 and never data. This covers a direct Lambda invoke and a misconfigured route.
- [ ] `GET /me` returns `{ email, roles, studentCode?, adviseeCount? }`.
- [ ] No handler compares group strings itself; every check goes through the shared module.

### [#81](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/81) · [V4][Backend] Graduation audit engine with 3-state verdict and checklist

**Priority:** MUST

**Description**
`domain/graduationAudit.ts` is a pure function. It takes the requirement tree, the student, the student's course records and the data status, and returns the audit result.

The result contains:
- **A verdict:** `ELIGIBLE`, `NOT_ELIGIBLE` or `INCOMPLETE_DATA`.
- **A checklist** where each condition is pass, fail, pending or no-data. The conditions are outstanding debt, student status, study duration, total credits, GPAX, the grade rules, and every category.
- **Per-category figures:** credits required, earned and pending, and the courses counted.
- **Minor progress.**
- **`dataStatus`:** `{ asOfTerm, importedAt, isStale, missingTerms, pendingCourses }`.
- **Human-readable reasons.**

TC1 needs the list of conditions not yet met; TC2 needs `dataStatus`, so the user can see how clearly incomplete data is reported.

**Related issues**
- Depends on #75 and #78.
- Blocks #83.
- Tested in #102.
- Precomputed in #125.

**Definition of Done**
- [ ] The engine is pure and deterministic: no I/O, no clock reads except through a passed-in "now".
- [ ] Grade handling:
  - A to D and S count as passed;
  - F, U and W never count;
  - I and IP count as pending credits;
  - a repeated course counts its credits once and uses its best grade for the "C or better" rule.
- [ ] A category's credits are the unique passed courses mapped to it or its descendants, compared with the category's own minimum. A course mapped to two categories counts in both.
- [ ] Only the 2.1.3 child that matches the student's plan applies.
- [ ] Free electives are computed last, from passed courses not counted anywhere else, excluding 100-level general-education courses.
- [ ] Minors never change the verdict; their progress is still reported.
- [ ] The verdict follows these rules:
  - `ELIGIBLE` only if every check passes on complete data.
  - `INCOMPLETE_DATA` only if every failing or unknown check could still change when missing terms or pending grades arrive.
  - `NOT_ELIGIBLE` otherwise. For example, outstanding debt gives `NOT_ELIGIBLE` even when data is incomplete.
- [ ] A student whose curriculum has no requirements (`cnc`) gets `INCOMPLETE_DATA` with the reason "no graduation requirements for this curriculum in the system".
- [ ] GPAX uses the registrar value when present. A computed GPAX is a labelled fallback.
- [ ] The study-duration check compares `regular_semesters_enrolled` with `max_regular_semesters` (16).

### [#82](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/82) · [V4][Backend] Registrar CSV import with batch history

**Priority:** MUST

**Description**
FR6 asks for an exchange method that suits the data. The registrar has no API. Its data changes about once per term, and it is personal data. So the exchange is a batch file, and the ADR in #71 records the alternatives.

**`POST /registrar/imports`** (staff only) accepts the CSV text and the as-of term, and imports it synchronously:
- The work happens in `importBatch()`, which does not depend on the transport, so the V6 asynchronous worker can reuse it.
- Duplicate files are detected by SHA-256.
- Every row is validated.
- Batch status is `applied`, `partial` or `failed`, and row errors are stored.
- A file that fails as a whole changes nothing.
- Each student's snapshot is replaced atomically.

**`GET /registrar/imports`** lists the batches.

**Related issues**
- Depends on #73 and #80.
- Blocks #83 and #98.
- Uses #76.
- Made asynchronous in #127.

**Definition of Done**
- [ ] Only `staff` can call either route: other roles get 403, and guests get 401.
- [ ] Importing the #76 files creates the `students` and `student_course_records` rows, and an `applied` batch with correct row and student counts.
- [ ] Uploading the same file again returns the existing batch and changes nothing.
- [ ] A file with a wrong header, wrong encoding or no data rows is stored as `failed`, and leaves every existing snapshot unchanged (row counts compared before and after).
- [ ] A file with some invalid rows is `partial`:
  - each rejected row is listed with its line number and reason;
  - a student with an invalid row keeps their previous snapshot, so no student is ever half-replaced.
- [ ] Each batch runs in one transaction, so a crash part-way leaves nothing half-applied.
- [ ] An oversized request returns 413 with a clear message.
- [ ] The largest file that fits the API Gateway 30-second and Lambda 6 MB limits is recorded for V6.
- [ ] `importBatch()` does not depend on API Gateway event types.
- [ ] Each batch records the uploader's email and the as-of term.

### [#83](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/83) · [V4][Backend] Graduation endpoints: own, advisees, any student

**Priority:** MUST

**Description**
Three routes serve graduation results:
- **`GET /graduation/me`** (student): finds the roster row whose `email` equals the verified token email.
- **`GET /graduation/students`**: an instructor sees their advisees, matched by `advisor_email`. Staff see every student, with search by code or name and paging.
- **`GET /graduation/students/{studentCode}`**: an instructor may open their own advisees only; staff may open any student.

Every response contains the student summary, the engine result and `dataStatus`.

**Related issues**
- Depends on #80, #81 and #82.
- Blocks #93 and #94.
- Supersedes #43 and #44.

**Definition of Done**
- [ ] A student whose email is in the roster gets their own result.
- [ ] A student with no roster row gets 404, with a message saying their registrar data has not been imported yet.
- [ ] No route lets a student read another student's result; every attempt gets 403.
- [ ] An instructor sees only students whose `advisor_email` equals their verified email. Asking for any other student returns 403.
- [ ] Staff can list and search all students by code or name, with paging.
- [ ] A coordinator who is not also in `instructor` or `staff` gets 403.
- [ ] Every response includes `dataStatus`. A student with missing terms gets `INCOMPLETE_DATA`, with the terms listed in `missingTerms`.
- [ ] Checked against the #76 data for every role.
- [ ] #43 and #44 are closed with comments pointing here.

### [#84](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/84) · [V4][Backend] Public graduation requirements endpoint

**Priority:** MUST

**Description**
FR1 asks for graduation conditions to be visible to guests. `GET /curriculum/{curriculumId}/requirements` is public. It returns:
- the category tree, with minimum credits and the courses in each category;
- the curriculum-level rules: 123 credits, GPAX 2.00, 16 regular semesters, no debt and normal status;
- the source document.

It returns no personal data.

**Related issues**
- Depends on #75 and #79.
- Blocks #95.

**Definition of Done**
- [ ] Returns the full tree for applied-cs and cis-cs, matching #75.
- [ ] For `cnc`, returns an explicit "requirements not available" state rather than an error.
- [ ] Works without a token and is not behind the JWT authorizer.
- [ ] An unknown curriculum returns 404; a malformed ID returns 400.
- [ ] Contains no student data.

### [#85](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/85) · [V4][Backend] Curriculum edit endpoints with optimistic locking

**Priority:** MUST (the 409 handling is SHOULD)

**Description**
FR7: coordinators add, move and remove courses in a study plan through `POST|PUT|DELETE /curriculum/{curriculumId}/entries`. Every write runs inside `withTx(actor, fn)`, which sets `app.actor_email` and `app.actor_role`, so the audit trigger records who made the change. `PUT` and `DELETE` carry the row's `version`; if it does not match, the API returns 409 with the current row, so two coordinators cannot silently overwrite each other.

**Related issues**
- Depends on #73 and #80.
- Blocks #96.
- Its audit rows feed #86.

**Definition of Done**
- [ ] Only `coordinator` can call these routes: other roles get 403, and guests get 401.
- [ ] Adding an entry, moving it (year, semester, plan) and removing it all work, and each change is visible through `GET /curriculum/{curriculumId}`.
- [ ] Each change writes exactly one `curriculum_edit_log` row, with `source = 'api'` and the coordinator's email and role.
- [ ] An invalid course code, plan, year or semester returns 400 with field errors. Plans are checked against the plans that exist in the database, which also fixes the V3 mismatch.
- [ ] *(SHOULD)* Of two edits based on the same `version`, the first succeeds and the second gets 409 with the current row. Nothing is overwritten silently.

### [#86](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/86) · [V4][Backend] Curriculum change history endpoint

**Priority:** MUST

**Description**
FR8: `GET /audit/curriculum-changes` (coordinator only) lists who changed what and when. Rows come newest first, with old and new values, the source (`api` or `db`) and a summary. It can be filtered by curriculum, entity type, actor and date range, and is paged.

**Related issues**
- Depends on #73 and #80.
- Blocks #96.

**Definition of Done**
- [ ] Only `coordinator` can read the history; everyone else gets 403.
- [ ] After a #85 edit, the newest row shows the editor's email, role, time, change type, and old and new values.
- [ ] A change made directly in DBeaver appears with `source = 'db'` and no actor email.
- [ ] Filters and paging work, and page size is capped at 100.
- [ ] No route updates or deletes log rows.

### [#87](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/87) · [V4][Backend] Q&A search and question submission

**Priority:** MUST

**Description**
FR2 without an LLM. Two public routes:
- **`GET /qa/search?q=`** returns:
  - ranked FAQ entries, matched by keyword containment;
  - related courses, matched by code or name;
  - a link to the page with the details.
- **`POST /qa/questions`** stores a question nobody has answered yet:
  - an optional contact email;
  - `asked_by_email` when the user is signed in.

The workflow for answering questions comes in #131.

**Related issues**
- Depends on #77 and #79.
- Blocks #97.
- Extended by #131.

**Definition of Done**
- [ ] Search works without a token. Thai queries without spaces match FAQ keywords. Course codes (for example `CS361`) and Thai or English course names return related courses.
- [ ] Results are capped and ordered by match score, and an empty query returns 400.
- [ ] A posted question is stored with status `open`.
  - Its text must be 3–1000 characters, and a contact email, if given, is validated.
  - HTML is stored as plain text and never rendered.
- [ ] `POST /qa/questions` has its own route throttle (configured in #89).
- [ ] The response confirms the question was recorded, and points to related FAQ entries or courses when any match.

### [#88](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/88) · [V4][Infra] Lambda in the VPC: LabRole, environment, security groups

**Priority:** MUST

**Description**
Deploy the #78 package as one API Lambda:
- **Role:** `LabRole`, the only role available.
- **Network:** attached to the VPC subnets RDS uses, with its own security group.
- **Environment:**
  - `DATABASE_URL` (host, database, user and password in one URL, without `sslmode`);
  - `ALLOWED_ORIGINS`;
  - `API_BASE_PATH` only when the stage is not `$default` (for example `/prod`).

  Staleness needs no setting: the expected latest term is derived from the current date.

The password is a Lambda environment variable, encrypted at rest. It is not in Secrets Manager because a Lambda inside the VPC would need a NAT gateway or an interface endpoint to reach it, which costs about $7–32 a month (ADR in #71). The timeout stays below API Gateway's 30-second limit.

Because the pool size is 1, each Lambda execution environment holds at most one database connection. Concurrency therefore caps the number of connections.

#46 asked for a least-privilege IAM review. `LabRole` cannot be narrowed in Learner Lab, so that issue's V4 part is a written gap plus the policy we would use in a normal account. #134 finishes the review.

**Related issues**
- Depends on #70 and #78.
- Blocks #89.
- Supersedes #46 (V4 part); its final part is #134.

**Definition of Done**
- [ ] Function configuration:
  - uses `LabRole`;
  - runtime is Node.js, with the version recorded;
  - handler is in `dist/`;
  - timeout is under 30 seconds;
  - memory size is recorded (it is the V6 baseline).
- [ ] Attached to at least two subnets and a dedicated security group that the RDS security group admits. `GET /health` reports `"database": "ok"`.
- [ ] Environment variables are documented in #108. The password appears in neither the repository nor the logs.
- [ ] The output of `aws lambda get-account-settings` is recorded, and connections are capped:
  - reserved concurrency keeps (concurrency × pool size 1) below RDS `max_connections`;
  - if the account limit is too low for reserved concurrency, that is documented and the account limit itself is the cap.
- [ ] The function's log group has a retention period (for example 14 days).
- [ ] #46 is closed for V4 with a note covering:
  - why `LabRole` cannot be narrowed in Learner Lab;
  - the least-privilege policy we would attach in a normal account;
  - that #134 does the final review.

### [#89](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/89) · [V4][Infra] HTTP API routes, JWT authorizer, throttling, CORS

**Priority:** MUST

**Description**
Configure the API Gateway HTTP API in front of the #88 Lambda:
- the Cognito JWT authorizer on protected routes;
- stage and route throttling;
- CORS for the HTTPS site.

When CORS is configured on an HTTP API, API Gateway answers preflight requests and replaces any CORS headers the Lambda returns. So the API Gateway setting is what applies once deployed, and the Lambda's allow-list (#79) serves only the local dev server. Both lists must match.

**Related issues**
- Depends on #69 and #88.
- Blocks every frontend issue at deploy time, plus #103 and #105.
- Supersedes #48.

**Definition of Done**
- [ ] The API is an HTTP API (not REST) with a Lambda proxy integration, payload format 2.0.
- [ ] JWT authorizer settings:
  - issuer: the Cognito user pool URL;
  - audience: the app client ID;
  - identity source: `$request.header.Authorization`.
- [ ] Public routes (no authorizer):
  - `GET /health`
  - `GET /courses`, `GET /courses/{id}`, `GET /curricula`
  - `GET /curriculum/{curriculumId}`, `GET /curriculum/{curriculumId}/electives`, `GET /curriculum/{curriculumId}/requirements`
  - `GET /qa/search`, `POST /qa/questions`
- [ ] Protected routes (JWT authorizer):
  - `GET /me`
  - `GET /graduation/me`, `GET /graduation/students`, `GET /graduation/students/{studentCode}`
  - `POST|PUT|DELETE /curriculum/{curriculumId}/entries`
  - `GET /audit/curriculum-changes`
  - `POST|GET /registrar/imports`
- [ ] A request with no token gets 401 from API Gateway, and so does an expired or forged token. A valid token reaches the Lambda.
- [ ] Throttling:
  - stage default rate and burst are set and recorded;
  - `POST /qa/questions` and `POST /registrar/imports` have stricter route limits;
  - exceeding a limit returns 429 (evidence in #105).
- [ ] CORS allows:
  - origins: the S3 HTTPS origin and the localhost dev origin;
  - methods: only those used;
  - headers: `Authorization` and `Content-Type`.

  Preflight succeeds from the deployed site.
- [ ] Stage access logging is on, in JSON with request ID, route, status, latency and the caller's email claim.
- [ ] The API URL is recorded for `frontend/config.js`.
- [ ] #48 is closed with a comment pointing here.

### [#90](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/90) · [V4][Infra] CloudWatch alarms with SNS email

**Priority:** SHOULD

**Description**
Availability needs detection, not only prevention. Alarms on the API, Lambda and RDS metrics send email through one SNS topic, so a failure during user testing is noticed without anyone watching the console. The #104 failure tests also use these alarms as evidence.

**Related issues**
- Depends on #88 and #89.
- Used by #104.
- Defined in the template in #117.

**Definition of Done**
- [ ] An SNS topic exists, and the developer's email subscription is confirmed.
- [ ] Alarms are defined:
  - Lambda `Errors` ≥ 1 in 5 minutes;
  - Lambda `Throttles` ≥ 1;
  - API Gateway `5xx` ≥ 5 in 5 minutes;
  - RDS `CPUUtilization` > 80 % for 15 minutes;
  - RDS `FreeStorageSpace` < 2 GB;
  - RDS `DatabaseConnections` close to the concurrency cap.
- [ ] Each alarm has fired at least once. For example, stopping RDS triggers the 5xx alarm, and the email arrives. Screenshots are kept.
- [ ] The number of alarms and their monthly cost (about $0.10 each) are noted.

### [#91](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/91) · [V4][Frontend] Design system and shared layout

**Priority:** MUST

**Description**
Redesign the site while keeping its existing colours.

`style.css`:
- **Colour:**
  - tokens for the existing palette;
  - darker shades so small text passes WCAG AA;
  - one status badge set and one table style for every page.
- **Typography:**
  - Prompt for headings and navigation, Sarabun for body text;
  - body line height of about 1.7 for Thai;
  - no letter-spacing on Thai text.
- **Layout:**
  - spacing and radius tokens;
  - three breakpoints: 640, 900 and 1200 px;
  - colour bands.
- **Cleanup:** remove unused CSS, every `!important`, and all inline and page-level styles.

`layout.js` builds the header, sidebar and footer from one place, with a menu that depends on the user's role. Each page then contains only `<div data-layout>`.

**Related issues**
- Blocks #92 and all page issues (#93 – #101).

**Definition of Done**
- [ ] The original palette is kept. Text colours used at small sizes pass WCAG AA 4.5:1, and the PR lists the contrast checks.
- [ ] Fonts:
  - Prompt for headings and navigation, Sarabun for body text;
  - both are loaded from one correct Google Fonts URL.
- [ ] No `letter-spacing` applies to Thai text, and body line height is about 1.7.
- [ ] Only the 640, 900 and 1200 px breakpoints remain, and every page works at 375 px with no horizontal scrolling.
- [ ] Every page uses the same status badge set (pass, warn, fail, info) and the same table style.
- [ ] A grep finds no `!important`, no page-level `<style>` blocks and no inline `style=` attributes.
- [ ] The header, sidebar and footer come only from `layout.js`:
  - menu items depend on the user's role;
  - the hamburger is a `<button>` with `aria-expanded`;
  - focus is managed when the menu opens and closes.
- [ ] Screenshots of every page at desktop width and at 375 px are attached to the PR.

### [#92](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/92) · [V4][Frontend] Shared client modules: config, API client, auth, audit renderer

**Priority:** MUST (retry and fallback are SHOULD)

**Description**
Every page shares a set of modules:
- **`config.js`:** the API base URL and the Cognito domain, client and redirect URL. It replaces the `auth-config.js` placeholder and the hard-coded `API_BASE`.
- **`api.js`** wraps `fetch`:
  - a timeout on every request;
  - retry with backoff, for GET requests only;
  - for public course data, the last good response is kept and shown if the API goes down;
  - clear messages for 401, 403, 404, 409, 429 and 503;
  - no `Authorization` header on public GET requests.
- **`auth.js`:**
  - Hosted UI sign-in with PKCE;
  - the `staff` role;
  - exact group matching, with users in several groups supported;
  - clears expired tokens;
  - decodes token claims as UTF-8, so Thai names display correctly.
- **`gradAudit.js`:** one renderer for graduation results, used by both graduation pages. It writes only through `textContent`, which removes the XSS at the old `graduation-status.html:186`.

**Related issues**
- Depends on #69 and #91.
- Blocks #93 – #101.
- Supersedes #42 (client side).

**Definition of Done**
- [ ] No page hard-codes the API URL or the Cognito settings, and `auth-config.js` is removed.
- [ ] Sign-in, callback, token storage and the role-based redirect work for all four groups and for a user in several groups.
- [ ] Group checks are exact: a group named `student-admin` does not grant `student`.
- [ ] Expired tokens are cleared and the user is sent to sign in again. Thai characters in claims display correctly.
- [ ] Every request times out after a set limit. 401, 403, 404, 409, 429, 503 and network errors each show a readable Thai message.
- [ ] *(SHOULD)* GET requests retry up to N times with exponential backoff and jitter. POST, PUT and DELETE never retry on their own.
- [ ] *(SHOULD)* When the API is down, course pages show the last data that loaded successfully, with a visible "offline data as of <time>" notice.
- [ ] `gradAudit.js` renders only through `textContent` and DOM APIs: a student name containing `<img src=x onerror=alert(1)>` shows as text.

### [#93](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/93) · [V4][Frontend] Student graduation page on registrar data

**Priority:** MUST

**Description**
TC1. `graduation-requirements.html` is for students only. It calls `GET /graduation/me` instead of using mock data, and keeps the page's existing structure:
- **Status band:** student status and outstanding debt.
- **Credits band:** minimum, registered, passed and pending credits.
- **Duration band:** the 16-regular-semester limit and the semesters studied so far.
- **GPA band:** the minimum and the current value.
- **Verdict:** the 3-state verdict, with a checklist of the conditions not yet met.
- **Data-freshness band.**
- **Category table:** required, earned, pending, GPA and status per category. Expanding a category shows which courses were counted in it.
- **Minor progress.**
- **Source:** the curriculum document the rules come from.

**Related issues**
- Depends on #83 and #92.
- Used by #104 and #106.
- Supersedes #43 (with #83).

**Definition of Done**
- [ ] The mock data is removed: the page loads from `GET /graduation/me`, `requireRole('student')` is active, and other roles are redirected.
- [ ] For every #76 case, the verdict and the list of unmet conditions match the expected results in the sample README.
- [ ] Outstanding debt, maximum study duration (16 regular semesters) and minimum credits (123) each show pass or fail.
- [ ] The data-status band shows:
  - the as-of term and the import date;
  - any stale or missing terms;
  - pending courses;
  - whom to contact.
- [ ] Expanding a category lists the courses counted in it. A course counted in two categories appears in both.
- [ ] A student with no registrar record sees a clear message rather than an empty page.
- [ ] The rules' source (the 2566 curriculum, TQF2) is shown on the page.

### [#94](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/94) · [V4][Frontend] Instructor and staff graduation status page

**Priority:** MUST

**Description**
TC2. On `graduation-status.html`:
- an instructor sees a list of their advisees;
- staff can search for any student;
- selecting a student shows the same result view as #93, read-only, through the shared `gradAudit.js`.

When registrar data is incomplete, the page must say plainly what is missing, as of when, and whom to contact. TC2 asks exactly how clearly the system states this.

**Related issues**
- Depends on #83 and #92.
- Used by #104 and #106.
- Supersedes #44 (with #83).

**Definition of Done**
- [ ] An instructor sees only their advisees. Staff can search any student by code or name.
- [ ] Selecting a student shows the #93 result view, read-only.
- [ ] For a student with missing terms or no data, the page states what is missing, as of which term and date, and whom to contact. A tester can understand it with no help from the developer.
- [ ] Opening a non-advisee's result by URL shows a 403 message, not an empty page.
- [ ] Students who open this page are redirected to their own page. A coordinator in neither `instructor` nor `staff` sees a no-access message.
- [ ] A test student name containing HTML renders as plain text.

### [#95](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/95) · [V4][Frontend] Public graduation requirements on the program page

**Priority:** MUST

**Description**
FR1 asks for graduation conditions to be visible without signing in. `program.html` gets a graduation-conditions section, loaded from `/curriculum/{curriculumId}/requirements`. It shows:
- the category tree, with minimum credits;
- the curriculum-level rules: total credits, GPAX, maximum study duration and the other conditions;
- the source document.

**Related issues**
- Depends on #84 and #92.

**Definition of Done**
- [ ] The section shows the category tree with minimum credits, plus GPAX, maximum study duration, the other conditions and the source.
- [ ] It works signed out and sends no `Authorization` header.
- [ ] For `cnc`, it says the requirements are not yet in the system instead of showing an empty table.
- [ ] Course codes in the tree link to the course details.

### [#96](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/96) · [V4][Frontend] Curriculum editor with change history

**Priority:** MUST

**Description**
FR7 and FR8. `curriculum-edit.html` lets a coordinator edit any of the three curricula. Plan options come from real data, which fixes the V3 options that did not match the database. Coordinators can add, move and remove plan entries; a version conflict (409) is handled; and a history panel shows the audit log.

**Related issues**
- Depends on #85, #86 and #92.

**Definition of Done**
- [ ] All three curricula can be selected, and plan options come from the API.
- [ ] A coordinator can add, move and remove a course in a plan, and the change is still there after a reload.
- [ ] *(SHOULD)* A 409 shows "someone changed this entry first" with the current values, and offers a reload.
- [ ] The history panel lists changes from `/audit/curriculum-changes` (who, what, when, old → new) and supports the filters.
- [ ] Non-coordinators are redirected with a message, and the API rejects them anyway.

### [#97](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/97) · [V4][Frontend] Q&A page

**Priority:** MUST

**Description**
FR2. The V1 Q&A page was removed. The new `qa.html` searches the FAQ and related courses, and lets a guest submit a question that has no answer yet.

**Related issues**
- Depends on #87 and #92.
- #132 adds the answer-status view.

**Definition of Done**
- [ ] Works signed out. The page has a labelled search box, FAQ results with their answer and link, and related courses.
- [ ] When nothing matches, the user can submit the question, optionally with a contact email, and sees a confirmation. Submitted text renders as plain text.
- [ ] The page is linked from the menu and from the home page.
- [ ] A 429 shows a readable "too many requests, try again shortly" message.

### [#98](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/98) · [V4][Frontend] Registrar import page

**Priority:** MUST

**Description**
FR6. A new staff-only page, `registrar-import.html`, used to:
- upload a registrar CSV;
- preview it before uploading;
- see each upload's outcome, including row errors;
- browse the history of batches, with the term the data is current to.

**Related issues**
- Depends on #82 and #92.
- Used by #104.
- Changed to direct-to-S3 upload by #127.

**Definition of Done**
- [ ] Only staff can open the page.
- [ ] Choosing a file and an as-of term shows the row count and the first rows before upload. A file above the #82 limit shows a size warning.
- [ ] After an upload, the page shows the batch status (`applied`, `partial` or `failed`), its counts, and each rejected row with line number and reason.
- [ ] The batch history shows status, as-of term, uploader and time, and the current data term is shown prominently.
- [ ] Re-uploading a file shows "already imported", with the original batch.

### [#99](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/99) · [V4][Frontend] Home page with role-based entry points

**Priority:** SHOULD

**Description**
A new `index.html`. Cards lead to course search, curricula and Q&A, plus role-specific cards:
- my graduation status;
- my advisees;
- registrar import;
- the curriculum editor.

Because the S3 REST endpoint serves no index document, the site's published entry URL names this file explicitly.

**Related issues**
- Depends on #92.

**Definition of Done**
- [ ] Signed-out users see only the public cards; a signed-in user also sees the cards for every role they hold.
- [ ] All links use explicit `.html` paths.
- [ ] Works at 375 px.

### [#100](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/100) · [V4][Frontend] Fix the course search page

**Priority:** MUST

**Description**
FR1 correctness. On `courses.html`:
- The elective table reads the wrong field names (around `courses.html:356-359`). It should load from `/curriculum/{curriculumId}/electives`.
- API values are inserted as HTML without escaping.
- Some filters are missing.
- Rows cannot be opened with the keyboard.

**Related issues**
- Depends on #92.

**Definition of Done**
- [ ] The elective table shows correct data from `GET /curriculum/{curriculumId}/electives` for all three curricula.
- [ ] Every API value is rendered as text: a course name containing `<b>` shows literally.
- [ ] The curriculum, year, semester, category and keyword filters combine correctly.
- [ ] Course rows open their details with Enter or Space and have a visible focus style.

### [#101](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/101) · [V4][Frontend] Role-based sign-in redirect; restyle the about and login pages

**Priority:** MUST (the restyle is SHOULD)

**Description**
After sign-in, each role is sent to its own starting page. V3 had no `staff` role and an incomplete redirect. `login.html` and `about-cs.html` also adopt the new design and formatting, and the about page's content is brought in line with the 2566 curriculum.

**Related issues**
- Depends on #92.

**Definition of Done**
- [ ] After sign-in, users land on:
  - student → their graduation page;
  - instructor or staff → the graduation status page;
  - coordinator → the curriculum editor;
  - a user in several groups → the home page, showing all their cards.
- [ ] The Google Fonts URL is fixed, and both files are readably formatted (no minified lines).
- [ ] *(SHOULD)* `about-cs.html` matches the 2566 curriculum: two majors, the 123-credit structure, at most 16 regular semesters, four minors, and career paths.

### [#102](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/102) · [V4][Testing] Unit tests: graduation engine, CSV parser, role parsing

**Priority:** MUST

**Description**
Unit tests (`node:test` run through `tsx`) cover the logic whose mistakes would give students a wrong answer: the graduation rules, registrar CSV parsing, and parsing of role claims.

**Related issues**
- Depends on #80, #81 and #82.
- Uses #76.
- Run in CI by #120.

**Definition of Done**
- [ ] `npm test` passes on a clean checkout.
- [ ] Engine tests include one per #76 case, plus these edge cases:
  - a repeated course with a better grade;
  - a course in two categories;
  - pending I and IP grades;
  - S and U grades;
  - a W grade;
  - free electives excluding 100-level general education;
  - the other plan's 2.1.3 ignored;
  - a minor not affecting the verdict;
  - the `cnc` curriculum.
- [ ] CSV parser tests cover:
  - a valid file;
  - a wrong header;
  - a UTF-8 BOM and CRLF line endings;
  - quoted commas;
  - Thai names;
  - an invalid grade, a duplicate row, and an empty file.
- [ ] Role-parsing tests cover every claim format from #80 and the multi-group union.
- [ ] Test names state the rule being checked. Line coverage of `src/domain/` is reported, with a target of at least 80 %.

### [#103](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/103) · [V4][Testing] Role access matrix and unauthorized-request tests

**Priority:** MUST

**Description**
A route-by-role access matrix is written down and tested automatically against the dev server; the deployed API is tested by hand with bad tokens. This replaces #49 and #50.

**Related issues**
- Depends on #83 – #89.
- Supersedes #49 and #50.

**Definition of Done**
- [ ] The matrix (every route × guest, student, instructor, staff, coordinator) is committed to the docs.
- [ ] Automated tests against the dev server check the expected status for every cell, including:
  - an instructor opening an advisee versus a non-advisee;
  - a student opening their own result versus another student's.
- [ ] On the deployed API, each of these returns 401: no token, an expired token, a token from another user pool, and a tampered token. The `curl` output is kept.
- [ ] No 4xx response contains data from the protected resource.
- [ ] #49 and #50 are closed with comments pointing here.

### [#104](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/104) · [V4][Testing] Failure tests: bad registrar file, missing terms, database stopped

**Priority:** MUST

**Description**
V4 requires the system to keep working when external data or channels are unavailable. These tests show how it behaves when the registrar sends a bad or incomplete file, when data goes stale, and when the database is down.

**Related issues**
- Depends on #93, #94 and #98.
- Uses #76 and #90.

**Definition of Done**
- [ ] A malformed file becomes a `failed` batch, and the previous snapshot is unchanged: row counts and one student's verdict are identical before and after.
- [ ] A partly invalid file becomes a `partial` batch: rejected rows are listed, and valid students are updated.
- [ ] A student with missing terms gets `INCOMPLETE_DATA` with the missing terms named, on both graduation pages.
- [ ] Data older than the stale threshold sets `isStale = true` and shows a banner.
- [ ] With RDS stopped:
  - public pages show the offline or last-good message *(SHOULD part)*;
  - protected pages show a 503 message;
  - `GET /health` reports the database as down;
  - the alarm email arrives (if #90 is done);
  - once RDS restarts, everything recovers without a redeploy.
- [ ] Results are recorded in the V4 test report as a table: scenario, expected, actual, evidence link.

### [#105](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/105) · [V4][Testing] k6 baseline load test

**Priority:** SHOULD

**Description**
Measure how the deployed system behaves under concurrent use (the Scale & Availability theme), and show that stage throttling actually returns 429. The numbers become the "before" figures for V6.

**Related issues**
- Depends on #89.
- Feeds #122.

**Definition of Done**
- [ ] k6 scripts for public course search and for `GET /graduation/me` (with a test token) are committed under `tests/load/`.
- [ ] Load is stepped up until throttling returns 429. p50 and p95 latency, the error rate and the 429 rate are recorded.
- [ ] For the same time window, these CloudWatch metrics are captured:
  - Lambda `Duration`, `Init Duration` and `Throttles`;
  - RDS `DatabaseConnections` and `CPUUtilization`.
- [ ] The estimated credit spent on the run (target ≤ $1) is recorded.

### [#106](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/106) · [V4][Testing] User testing of TC1 and TC2 with at least 3 real users

**Priority:** MUST

**Description**
The course requires V4 to be tested by at least 3 real users from at least 2 roles. Each tester gets the scenario and the goal only, never step-by-step instructions. For each tester we record:
- whether they finished on their own;
- where they got stuck;
- their suggestions.

Where possible, testers include the three people suggested in the Group 12 brief, plus students.

**Related issues**
- Depends on #93 and #94.
- Uses #69 (tester accounts) and #76 (data).

**Definition of Done**
- [ ] Sessions are scheduled for 28–30 Oct 2026 with at least 3 real users from at least 2 roles (for example, two students and one instructor or staff member).
- [ ] TC1: a student works out whether they can graduate, and names the unmet conditions.
- [ ] TC2: an instructor or staff member checks an advisee whose data is incomplete, and rates how clearly the limitation is stated.
- [ ] Per tester, the record includes:
  - role and task;
  - whether they succeeded without help;
  - time taken;
  - where they got stuck;
  - their suggestions;
  - consent to keep notes and screenshots.
- [ ] Every problem found becomes an issue tagged with the tester ID. Fixes made before 2 Nov are linked.
- [ ] Results are written to `document/v4/user-testing-v4.md`.

### [#107](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/107) · [V4][Docs] Code review V4

**Priority:** MUST

**Description**
Record the V4 code review as evidence of engineering practice. For every finding: where it is, why it matters, what changed, and how the fix was verified.

**Related issues**
- Depends on #78 – #101.

**Definition of Done**
- [ ] `document/v4/code-review-v4.md` lists each finding with file:line, severity, why it matters, the change, and how it was verified.
- [ ] It covers these V3 findings:
  - mock data on both graduation pages;
  - missing authorization checks;
  - the XSS in `graduation-status.html`;
  - the elective field-name bug;
  - the `students` primary key;
  - the missing role `CHECK`;
  - the mutable audit log;
  - the oversized Lambda zip.
- [ ] It ends with:
  - a suggested branch and commit split, by issue;
  - a warning that local `main` is behind `origin/main`.

### [#108](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/108) · [V4][Docs] Learner Lab deploy guide and local testing guide

**Priority:** MUST

**Description**
A step-by-step guide that someone else could follow in a new Learner Lab, plus a guide for testing locally without spending credit.

**Related issues**
- Depends on #68 – #90.
- Replaced by the script-based guide in V5-10.

**Definition of Done**
- [ ] `document/deploy/deploy-learner-lab.md` covers, in order:
  1. Learner Lab basics: starting the lab, region, credential lifetime, watching the budget, `LabRole`, stopping RDS, the weekly `pg_dump`.
  2. Step 0: inventory and reuse.
  3. AWS CLI or CloudShell.
  4. RDS and its security group.
  5. Migrations and seeds through DBeaver.
  6. The S3 HTTPS site.
  7. The Lambda.
  8. The HTTP API, with authorizer, throttling and CORS.
  9. Cognito.
  10. Alarms and SNS.
  11. `config.js` and the site upload.
  12. A per-role test checklist.
  13. A cost table and a shutdown checklist.
- [ ] The guide has been followed once from scratch, and the time taken is recorded.
- [ ] `document/deploy/local-testing.md` covers:
  - Docker Postgres, the dev server and a static file server;
  - why LocalStack is not used in V4;
  - where LocalStack could help in V6.
- [ ] Neither guide contains secrets or real personal data.

### [#109](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/109) · [V4][Docs] README update

**Priority:** MUST

**Description**
The V3 README lists four routes that do not exist. Update it to match the V4 system.

**Related issues**
- Depends on #108.

**Definition of Done**
- [ ] The README lists only routes that exist, with the access required for each.
- [ ] It covers setup, build, tests and local running, and links to:
  - the deploy guide;
  - the architecture and ER documents;
  - this issue file.
- [ ] The AI usage declaration is updated for V4.

### V4-44 · [V4][Frontend] Header: room for the logo, one-line centred navigation, shorter footer

**Priority:** MUST

**Description**
Review feedback on the redesigned pages:

- The logo was squeezed against the top and bottom of the 64 px header.
- Navigation labels wrapped onto two lines, sat below the vertical centre, and were not centred in their tabs.
- The footer repeated the curriculum source line ("ข้อมูลหลักสูตรอ้างอิง มคอ.2 หลักสูตรปรับปรุง พ.ศ. 2566"), which belongs on the content pages, not on every page.

Fix:

- Header height 72 px; brand badge 42 px.
- Brand text on one line (`white-space: nowrap`).
- Navigation links are flex items stretched to the header height, centred with `align-items: center` and `line-height: 1.2`; the active tab's bar sits on the header's bottom edge.
- The top bar shows public pages only; role pages live in the side menu (V4-45). It is hidden below 1200 px, where the drawer holds every link.
- On phones the sign-in/out button is icon-only, with a visually hidden label.
- The source line is removed from the footer.

**Related issues**
- Follows #91.
- Related to V4-45 and V4-51.

**Definition of Done**
- [x] The logo has clear space above and below at every width.
- [x] Navigation labels stay on one line, vertically and horizontally centred, at 1200 px and wider.
- [x] No page scrolls horizontally because of the header at 375, 768, 1000, 1280 or 1440 px.
- [x] The footer no longer shows the มคอ.2 source line.

### V4-45 · [V4][Frontend] Side navigation on every page

**Priority:** MUST

**Description**
The side menu existed but could only be opened below 900 px. On desktop the role pages could only be reached through the top bar, which had no room for them.

`layout.js` now wraps the side menu and `<main>` in `.app-shell`:

- **1200 px and wider:** the menu is docked beside the content, sticky under the header, and scrolls on its own.
- **Below 1200 px:** it is an off-canvas drawer opened by the menu button. It closes with the close button, the backdrop or Escape, and focus returns to the menu button.
- Crossing the breakpoint while the drawer is open resets the drawer state.
- The menu has two sections: public pages, and pages for the signed-in user's roles. The current page is highlighted (`aria-current="page"`).
- Every menu item is at least 44 px high.

No page markup changed: pages keep `<header id="site-header">`, `<main id="main">` and `<footer id="site-footer">`.

**Related issues**
- Follows #91.
- Related to V4-44.

**Definition of Done**
- [x] The side menu is visible on desktop without any click, and is a drawer on tablets and phones.
- [x] Role pages appear only for users with that role.
- [x] Keyboard: Tab reaches every item, Escape closes the drawer, and focus is not lost.
- [x] Tested at 375 px and 1280 px.

### V4-46 · [V4][Frontend] Course detail dialog: details smaller than the course name

**Priority:** SHOULD

**Description**
In the course dialog (`courses.html`, `program.html`), the details (credits, English name, term in the plan, category) used the same size and weight as the Thai course name in the dialog header, so the name did not stand out.

The details are now a definition list (`<dl class="detail-list">`): labels muted, values 15 px regular. The course name is 24 px, weight 500.

**Related issues**
- Follows #100.

**Definition of Done**
- [x] The Thai course name is the largest text in the dialog.
- [x] Detail labels and values are smaller than the name and not bold.
- [x] Prerequisites still show AND/OR groups.

### V4-47 · [V4][Frontend] Program page: curriculum label, study plan by year, requirement course list

**Priority:** MUST

**Description**
Three problems on `program.html`:

1. **"null" above the curriculum chips.**
   - Cause: `chipGroup()` in `ui.js` passed `null` (no label) to the native `replaceChildren()`, which prints it as the text "null".
   - Fix: optional children are filtered out first, and the group now has the label "หลักสูตร".
2. **Uneven term grid.** Term cards wrapped by available width, so one year could be split across rows.
   - Fix: one row per study year: two equal columns for terms 1 and 2, three when the year has a summer term.
   - Every row spans the same width, so two-column cards stretch to line up with three-column rows.
   - On tablets: two columns; on phones: one.
3. **Overlapping bullets in the graduation requirements.** After "ดูรายวิชา", the course list kept the default list bullets inside a wrapping flex container, and the bullets overlapped the credit numbers.
   - Fix: a bullet-free grid list with three columns: code | name | credits.

**Related issues**
- Follows #95.

**Definition of Done**
- [x] No "null" text on the page; the curriculum chips are labelled "หลักสูตร".
- [x] Each study year is one row: 2 columns, or 3 with a summer term; all rows have the same width.
- [x] Requirement course lists show code, name and credits without overlap.
- [x] No horizontal scrolling at 375 px.

### V4-48 · [V4][Database] Remove the cnc sample student (6809650019) from the registrar test data

**Priority:** SHOULD

**Description**
The synthetic export contained 6809650019, a cnc student whose curriculum has no graduation requirements in the system. On `graduation-status.html` the student only ever showed "rules not configured", which confused reviewers and added nothing to the TC2 scenarios.

Changes:

- Removed the student from `db/sample-registrar/generate_samples.py` and regenerated the CSV files. `registrar_2569-1.csv` now has 9 students and 366 rows.
- The engine behaviour for an unconfigured curriculum (`INCOMPLETE_DATA`) is still unit-tested. The test builds that student in code instead of reading it from the sample file.
- Updated the counts and the TC2 task list in the V4 documents.

**Related issues**
- Follows #76.
- Related to #102 and #106.

**Definition of Done**
- [x] 6809650019 appears in no sample file, page or document.
- [x] `npm test` passes, including the unconfigured-curriculum case.
- [x] The local database is reloaded and the staff list shows 9 students.

### V4-49 · [V4][Frontend] Curriculum editor: added courses not visible in the plan table; history cluttered by seed rows

**Priority:** MUST

**Description**
A coordinator added TU111 to the applied-cs "โครงงาน" plan. The change history showed the insert, but the course did not appear in the table, so it could not be edited or deleted.

**Cause.**

- The API returned the entry correctly.
- The table showed one plan at a time and opened on the first plan ("สหกิจศึกษา"), so the new row was filtered out.
- The history also listed about 200 seed inserts into the graduation-requirement tables, which made it look as if many courses had been added.

**Fix.**

- The plan filter defaults to "ทุกแผน" (all plans), and the table has a plan column.
- After a save, the filters switch to the saved row's plan and code, and the row is highlighted and scrolled into view.
- The history has a "group" filter, defaulting to study-plan changes:
  - plan: `curriculum_courses`, `courses`, `course_prerequisites`, `curriculum_elective_courses`;
  - requirements: `grad_requirement_*`, `curricula`;
  - all.
- Backend: `GET /audit/curriculum-changes?group=plan|requirements`; any other value returns 400.
- Course rows match every curriculum filter, because courses are shared.

**Related issues**
- Follows #86 and #96.

**Definition of Done**
- [x] A course added to any plan is visible and highlighted immediately, and can be edited and deleted.
- [x] The default history shows only study-plan changes; seed rows are reachable through the filter.
- [x] An invalid `group` value returns 400.
- [x] The add → edit → delete flow is tested in the browser, and each step appears in the history.

### V4-50 · [V4][Frontend] Registrar import: column list overflows the format panel

**Priority:** SHOULD

**Description**
"รูปแบบไฟล์ที่รองรับ" showed the 17 column names as one comma-joined string with no spaces, which cannot wrap and ran outside the panel.

Fix:

- The columns are an ordered list of badges that wrap.
- A "คัดลอกแถวหัวคอลัมน์" button copies the exact header line.
- Answer text in collapsible panels uses `overflow-wrap: anywhere`.

**Related issues**
- Follows #98.
- Related to #108 (CSV contract).

**Definition of Done**
- [x] No element of the format panel extends past its border at any tested width.
- [x] The copied header matches the contract exactly.

### V4-51 · [V4][Frontend] Readability pass: type scale and font weights

**Priority:** SHOULD

**Description**
Too much text was bold (weight 600), so headings did not stand out from labels, table headers, course codes, badges and numbers. The guidance applied came from the `ui-ux-pro-max` skill:

- dark body text on a light background;
- a consistent type scale;
- body text not smaller than 16 px.

Changes in `style.css`:

- **Type scale:**
  - 13 px: labels and badges;
  - 15 px: secondary text and tables;
  - 17 px: body (Sarabun has a small x-height);
  - 19 px: card titles;
  - 24 px: section titles;
  - 32 px: page titles.
- **Weight 600 is kept only for:** the page title (h1), the hero title and the graduation verdict.
- **Weight 500 for:** section headings, table headers, course codes, statistic values, the current menu item.
- **Weight 400 for:** form labels, badges, menu items, FAQ questions, the signed-in user's name.
- No letter-spacing on Thai text (unchanged rule).

**Related issues**
- Follows #91.
- Related to V4-44 – V4-50.

**Definition of Done**
- [x] Bold is limited to the elements listed above on every page.
- [x] Body text is at least 16 px on phones and desktop.
- [x] Text contrast stays at WCAG AA (4.5:1) for body text.
- [x] Every page reviewed at 375 px and 1280 px.

---

# V5–V7 — สปรินต์สุดท้าย (ส่งรวมใน Final Report 3 ธ.ค. 2569)

V5 และ V6 ยังไม่ได้ส่งตามกำหนดเดิม (9 และ 16 พ.ย.) ข้อกำหนด Final (`document/final/final-requirements.md`) ให้ส่งรวมกับ V7 ภายใน **3 ธ.ค. 2569 23:59 น.** issue ชุดนี้ออกแบบใหม่ให้ทันเวลา ใช้แทน design V5–V7 เดิม 30 ข้อ

- **Cut-line:** ทำ MUST ทั้งหมดก่อน SHOULD ทำเมื่อมีเวลา ถ้าไม่ทันให้ตัดตามลำดับนี้
  1. draw.io
  2. CSP (#132)
  3. DB role (#131)
  4. purge schedule (#130)
  5. memory sweep ลดเหลือ 2 ค่า (#125)
- **ห้ามตัด:**
  - rebuild แบบจับเวลา 1 รอบ (#119)
  - baseline + before–after อย่างน้อย 1 การเปลี่ยนแปลง (#122, #126)
  - access matrix (#133)
  - failure test 1 แบบ (#134)
  - Evidence Index (#137)
  - feedback จริง (#138)
- **ย้ายไปเป็น future work:**
  - precompute `graduation_results`
  - async import ผ่าน S3 + DLQ
  - Q&A answering workflow
  - Multi-AZ, CloudFront, WAF (นอก Learner Lab)
- **หลักฐานทุกชิ้นต้องรันจริง** และเก็บใน `evidence/` อ้างจาก `document/final/evidence-index.md`

## V5 — Infrastructure & Deployment Automation

| ID | Title | ความสำคัญ | ขึ้นกับ |
|---|---|---|---|
| [#113](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/113) | [V5][Infra] Spike: verify SAM, Secrets Manager and Learner Lab limits | MUST | — |
| [#114](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/114) | [V5][Database] Numbered migrations, migration runner and db-admin Lambda | MUST | — |
| [#115](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/115) | [V5][Infra] Data stack: private RDS, security groups, generated secret | MUST | #113 |
| [#116](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/116) | [V5][Infra] App stack: S3 site, Cognito, Lambdas, HTTP API, alarms | MUST | #114, #115 |
| [#117](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/117) | [V5][Infra] Deploy, teardown and helper scripts for CloudShell | MUST | #116 |
| [#118](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/118) | [V5][Testing] CI workflow on GitHub Actions | MUST | #114 |
| [#119](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/119) | [V5][Testing] Timed teardown and rebuild rehearsal | MUST | #117 |
| [#120](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/120) | [V5][Docs] V5 architecture, ADRs and deploy guide in Thai | MUST | #119 |

### [#113](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/113) · [V5][Infra] Spike: verify SAM, Secrets Manager and Learner Lab limits

**ความสำคัญ:** MUST

**รายละเอียด**
ตรวจก่อนเขียน template จริงว่า Learner Lab ยอมให้ทำสิ่งที่ V5 ต้องใช้ จะได้ไม่เสียเวลา rollback stack ที่สร้างช้า

**Issue ที่เกี่ยวข้อง**
- ต้องทำก่อน #115 และ #116

**Definition of Done**
- [ ] CloudShell มี `sam --version`, `node --version`, `aws --version` และบันทึกเวอร์ชันไว้
- [ ] บันทึกผล `aws lambda get-account-settings` (concurrency limit) และ `aws s3control get-public-access-block` (account-level)
- [ ] บันทึก PostgreSQL engine version ที่จะ pin จาก `aws rds describe-db-engine-versions`
- [ ] ยืนยันว่า `sam deploy --resolve-s3` สร้าง managed bucket ได้ และ CloudFormation ใช้ `LabRole` ได้
- [ ] บันทึกว่า API, Lambda, S3 และ RDS ยังตอบได้หรือไม่หลังจบ lab session (ใช้กับเรื่องการเข้าถึงระบบตอนอาจารย์ตรวจ)
- [ ] ผลทั้งหมดอยู่ใน `evidence/v5/spike.txt`

### [#114](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/114) · [V5][Database] Numbered migrations, migration runner and db-admin Lambda

**ความสำคัญ:** MUST

**รายละเอียด**

V4 รัน SQL ด้วยมือใน DBeaver ทีละไฟล์ แต่ V5 ทำ RDS เป็น private เลยต้องรัน migration จากใน VPC

**ไฟล์ migration**
- ย้าย SQL เดิมเป็นไฟล์มีเลขลำดับใน `db/migrations/`:
  - `0001_schema_v3`
  - `0002_migration_v4`
  - `0003_seed_curricula`
  - `0004_seed_v4_requirements`
  - `0005_seed_v4_faq`
- ตัด `BEGIN`/`COMMIT` ออก ให้ runner เป็นคนคุม transaction

**Runner `backend/src/lib/migrate.ts`**
- ใช้ `pg_advisory_lock`
- บันทึกตาราง `schema_migrations` (version, name, sha256, applied_at)
- รันหนึ่ง transaction ต่อหนึ่งไฟล์
- หยุดถ้า checksum ของไฟล์ที่เคยรันไม่ตรง

**Lambda `db-admin`** มีคำสั่ง:
- `status`: ประวัติ migration + `SHOW rds.force_ssl`
- `migrate`
- `seed-sample`
- `purge-usage` (ใช้ใน #130)

`db/local/apply-all.sh` ใช้ runner เดียวกัน

**Issue ที่เกี่ยวข้อง**
- ต่อจาก #73, #74, #75, #77
- ต้องทำก่อน #116 และ #118

**Definition of Done**
- [ ] DB ว่าง: migrate ครั้งเดียวได้ schema + seed ครบ ผลเหมือน V4 (เกณฑ์ 44 หมวด, FAQ 12)
- [ ] รันซ้ำไม่มีอะไรเปลี่ยน
- [ ] แก้ไฟล์ที่รันแล้วต้องหยุดพร้อม error
- [ ] DB V4 ที่มีข้อมูลอยู่แล้ว: คำสั่ง `baseline` บันทึกไฟล์เดิมว่ารันแล้วโดยไม่รันซ้ำ
- [ ] unit test ของ runner ผ่าน

### [#115](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/115) · [V5][Infra] Data stack: private RDS, security groups, generated secret

**ความสำคัญ:** MUST

**รายละเอียด**

`infra/data.yaml` (stack `g12-data`) มี:
- security group ของ Lambda และ DB (DB รับเฉพาะจาก Lambda SG)
- DB subnet group ข้าม default VPC subnets (ส่งเป็น parameter)
- Secrets Manager secret ที่สร้าง password เอง
  - `ExcludePunctuation`, ยาว 32
  - ไม่ตั้ง `Name` เพื่อให้สร้างใหม่ได้ทันทีหลังลบ
- RDS PostgreSQL:
  - single-AZ, `PubliclyAccessible: false`
  - pin `EngineVersion`
  - backup 7 วัน
  - `DeletionPolicy: Snapshot`
  - ไม่ตั้ง `DBInstanceIdentifier`
- condition `IsRestore` สำหรับ restore จาก snapshot (ละ `MasterUsername`, `MasterUserPassword`, `DBName`)

แยก stack เพราะ RDS เป็น stateful และสร้างช้า (~15 นาที) จึงไม่ควร rollback ไปพร้อม app

**Issue ที่เกี่ยวข้อง**
- ต่อจาก #70 (RDS แบบมือ)
- ต้องทำก่อน #116 และ #134

**Definition of Done**
- [ ] `cfn-lint` ผ่าน
- [ ] stack สร้างสำเร็จ และ RDS ไม่มี public endpoint
- [ ] output มี DB endpoint, secret ARN และ Lambda SG ID
- [ ] password ไม่อยู่ใน repo และไม่อยู่ใน log

### [#116](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/116) · [V5][Infra] App stack: S3 site, Cognito, Lambdas, HTTP API, alarms

**ความสำคัญ:** MUST

**รายละเอียด**

`infra/app.yaml` (stack `g12-app`) มี:
- **S3 site bucket + public-read policy:** ตั้ง `BlockPublicPolicy` และ `RestrictPublicBuckets` เป็น false
- **Cognito:**
  - pool, 4 groups
  - SPA client (callback = URL HTTPS ของ bucket)
  - perf client สำหรับ load test (`ALLOW_ADMIN_USER_PASSWORD_AUTH`)
  - domain `g12-cs361-<account>`, `ManagedLoginVersion: 1`
- **Lambda `api` และ `db-admin`:**
  - `Role: LabRole`, อยู่ใน VPC
  - `CodeUri` = zip ที่ build แล้ว
  - ไม่ตั้ง `FunctionName`
  - log group ผูกกับชื่อ stack
- **HTTP API:**
  - JWT authorizer (`issuer`/`audience` ตัวเล็ก, audience = SPA + perf client)
  - route เหมือน #89 ทุกเส้น: 9 public (`Authorizer: NONE`), 10 private
  - ไม่มี `{proxy+}` หรือ `OPTIONS`
  - throttling เป็น parameter
  - JSON access log ที่มี `integrationLatency`
- **CloudWatch alarms + SNS email**

ห้ามใช้ `Policies`, `DeploymentPreference` หรือ `ScheduleV2` เพราะทั้งหมดสร้าง IAM role

**Issue ที่เกี่ยวข้อง**
- ต่อจาก #68, #69, #88, #89, #90
- ต้องทำก่อน #117

**Definition of Done**
- [ ] `cfn-lint` ผ่าน
- [ ] unit test: route ใน template ตรงกับ `routes` ที่ export จาก `api.ts`
- [ ] stack สร้างสำเร็จด้วย `LabRole` เท่านั้น (ไม่มี `AWS::IAM::*` ใน template)
- [ ] `GET /health` ได้ `"database":"ok"` และ request ไม่มี token ไป route private ได้ 401 จาก API Gateway

### [#117](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/117) · [V5][Infra] Deploy, teardown and helper scripts for CloudShell

**ความสำคัญ:** MUST

**รายละเอียด**

script ใน `scripts/` (ทุกตัวมี `set -euo pipefail` ห้าม `set -x` และ `tee` log ลง `evidence/v5/`):

- **`deploy.sh`:**
  1. preflight (account, region, tools, tests)
  2. build zip
  3. `sam deploy` ทั้ง 2 stack (`--parameter-overrides` ส่ง output ข้าม stack)
  4. `db-admin migrate`
  5. สร้าง `frontend/config.js` จาก stack output
  6. `aws s3 sync`
  7. smoke test
  8. สรุปเวลา
- **`teardown.sh`:** ล้าง bucket แล้วลบ stack ย้อนลำดับ และจับเวลา
- **`seed-users.sh`:** สร้าง test user 5 role จากไฟล์ที่อยู่นอก git
- **`get-token.sh`:** ID token ผ่าน perf client
- **`e2e-roles.sh`:** access matrix

**Issue ที่เกี่ยวข้อง**
- ต้องทำก่อน #119, #121, #133

**Definition of Done**
- [ ] deploy ครั้งแรกจาก CloudShell สำเร็จด้วยคำสั่งเดียว (หลัง spike)
- [ ] รัน `deploy.sh` ซ้ำโดยไม่เปลี่ยนอะไรแล้วผ่าน (idempotent)
- [ ] log ไม่มี password หรือ token
- [ ] เขียนชัดว่าขั้นไหนยังต้องทำมือ (ยืนยันอีเมล SNS, ตั้งรหัสผ่าน test user ครั้งแรก)

### [#118](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/118) · [V5][Testing] CI workflow on GitHub Actions

**ความสำคัญ:** MUST

**รายละเอียด**

`.github/workflows/ci.yml` ทำงานทุก PR และ push เข้า `main`:
- `npm ci`, typecheck, unit tests
- Postgres service container + runner migrate บน DB ว่าง
- `cfn-lint` (pin เวอร์ชัน) กับ `infra/*.yaml`

CI ไม่ deploy เพราะ credentials ของ Learner Lab หมดอายุทุก 4 ชั่วโมง และสร้าง IAM user หรือ OIDC role ไม่ได้ (เป็น ADR)

**Issue ที่เกี่ยวข้อง**
- ต่อจาก #102

**Definition of Done**
- [ ] CI เขียวบน PR ของ V5
- [ ] CI แดงเมื่อ test พังหรือ template ผิด (ทดลองใน branch แล้วบันทึกลิงก์)
- [ ] ลิงก์ run อยู่ใน Evidence Index (E08)

### [#119](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/119) · [V5][Testing] Timed teardown and rebuild rehearsal

**ความสำคัญ:** MUST

**รายละเอียด**
หลักฐานหลักของ V5: ลบระบบทั้งหมด แล้วสร้างใหม่จาก repo ด้วย script ใน DB ว่าง จากนั้น migrate และ import ข้อมูลตัวอย่าง จับเวลาทุกขั้น

**Issue ที่เกี่ยวข้อง**
- ต้องทำหลัง #117
- ใช้เป็น evidence E10 และ E11

**Definition of Done**
- [ ] log `teardown.sh` และ `deploy.sh` มีเวลาเริ่ม/จบ
- [ ] export `describe-stack-events` เป็น JSON
- [ ] หลัง rebuild: smoke test ผ่าน, access matrix (#133) ผ่าน, import CSV ตัวอย่างได้ผลตามที่คาด
- [ ] เขียนผลจริงในเอกสาร V5: เวลารวม ส่วนที่ยังต้องทำมือ ปัญหาที่เจอ

### [#120](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/120) · [V5][Docs] V5 architecture, ADRs and deploy guide in Thai

**ความสำคัญ:** MUST

**รายละเอียด**

`document/v5/architecture-v5.md` (ภาษาไทย) มี:
- diagram V5
- ADR:
  - SAM แทน CDK/Terraform/Console
  - 2 stack ตาม lifecycle
  - private RDS + migration Lambda
  - secret แบบ dynamic reference
  - deploy จาก CloudShell + CI-only
- ผล rebuild

`document/deploy/deploy-learner-lab.md` เขียนใหม่สำหรับ deploy ด้วย script

**Definition of Done**
- [ ] เอกสารตรงกับ template และ script จริง
- [ ] ผลตัวเลขทุกค่ามาจาก log ที่ commit แล้ว
- [ ] README มีขั้นตอนทำซ้ำ

## V6 — Performance & Cost

| ID | Title | ความสำคัญ | ขึ้นกับ |
|---|---|---|---|
| [#121](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/121) | [V6][Testing] Instrumentation, large dataset and k6 scenarios | MUST | #117 |
| [#122](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/122) | [V6][Testing] Baseline measurement and bottleneck analysis | MUST | #121 |
| [#123](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/123) | [V6][Backend] Bundle the Lambda code with esbuild | MUST | #122 |
| [#124](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/124) | [V6][Backend] In-memory cache for rules and catalog, Cache-Control on public reads | MUST | #122 |
| [#125](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/125) | [V6][Infra] Lambda memory sweep | SHOULD | #123 |
| [#126](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/126) | [V6][Testing] After measurement, before–after comparison and cost model | MUST | #123, #124 |
| [#127](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/127) | [V6][Docs] V6 architecture and performance/cost report in Thai | MUST | #126 |

### [#121](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/121) · [V6][Testing] Instrumentation, large dataset and k6 scenarios

**ความสำคัญ:** MUST

**รายละเอียด**

- **Instrumentation:** log ของแต่ละ request มี `dbMs`, `queries`, `cold`
- **Dataset:** `generate_samples.py --students 1000` แล้ว import เป็นก้อน ก้อนละ 250 คน (ขีดจำกัด 5 MB ต่อไฟล์)
- **k6 scenario ใน `perf/k6/`:**
  - (ก) ตรวจการจบ: `GET /graduation/me` ด้วย token นักศึกษา และ `GET /graduation/students/{code}` ด้วย token เจ้าหน้าที่ สุ่มรหัสจาก dataset
  - (ข) อ่านหลักสูตรสาธารณะ: `GET /curriculum/{id}` และ `/requirements`
- **รูปแบบโหลด:**
  - `constant-arrival-rate` 5/10/15 rps
  - step load แยก 1 รอบ
  - `scripts/cold-start.sh` บังคับ cold start 20 ครั้ง (เปลี่ยน env nonce)

**Definition of Done**
- [ ] script รันจาก CloudShell ได้ และเขียนผลเป็น JSON ลง `evidence/v6/<ขั้น>/`
- [ ] latency นับเฉพาะ 2xx ส่วน 429 นับแยก
- [ ] Logs Insights query ที่ใช้ commit ไว้ใน `perf/queries/`

### [#122](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/122) · [V6][Testing] Baseline measurement and bottleneck analysis

**ความสำคัญ:** MUST

**รายละเอียด**

วัด baseline บน environment ที่ rebuild แล้ว (#119): build แบบ tsc zip, memory 512 MB

**ระเบียบวัด**
- warm-up 1 นาที
- รอบละ 3 นาที รัน 3 ครั้ง แล้วใช้ median
- ตรวจ RDS `CPUCreditBalance`

**ระบุ bottleneck จากหลักฐาน**
- สัดส่วน `dbMs` ต่อ duration
- จำนวน query ต่อ request
- init duration
- ขีด throttle และ concurrency

**Definition of Done**
- [ ] ผลดิบ + ตาราง p50/p95/p99, error rate, throughput พร้อม git SHA และ parameter
- [ ] สรุป bottleneck ที่อ้างตัวเลขจริง

### [#123](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/123) · [V6][Backend] Bundle the Lambda code with esbuild

**ความสำคัญ:** MUST

**รายละเอียด**
- `package.mjs --bundle` ใช้ esbuild รวมโค้ดเป็นไฟล์เดียว minify (คง `pg` เป็น external ได้ถ้าจำเป็น)
- คัดลอก `certs/` และ `migrations/` ไปไว้ข้าง bundle
- ตั้ง `DB_CA_PATH` ใน template

สมมติฐาน: package เล็กลง → init duration ลดลง

**Definition of Done**
- [ ] ขนาด package และ init duration ก่อน/หลัง (cold start 20 ครั้ง)
- [ ] latency ตอน warm ไม่แย่ลง
- [ ] unit tests และ smoke test ผ่าน

### [#124](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/124) · [V6][Backend] In-memory cache for rules and catalog, Cache-Control on public reads

**ความสำคัญ:** MUST

**รายละเอียด**
- `backend/src/lib/cache.ts`: cache ใน module scope มี TTL 5 นาที
  - ใช้กับ requirement tree (`graduationProvider.loadRules`) และ catalog/curriculum
  - ลด query ของการตรวจจบจาก 5 เหลือ 2 ตอน warm
- GET สาธารณะส่ง `Cache-Control: public, max-age=300`
- trade-off: ข้อมูลหลักสูตรที่แก้แล้วอาจเห็นช้าไปสูงสุด 5 นาที (เขียนใน ADR)

**Definition of Done**
- [ ] `queries` ต่อ request ลดลงตามที่คาด (ดูจาก log)
- [ ] วัดเทียบกับขั้นก่อนหน้าภายใต้เงื่อนไขเดียวกัน
- [ ] test ว่าค่าที่ cache หมดอายุตาม TTL

### [#125](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/125) · [V6][Infra] Lambda memory sweep

**ความสำคัญ:** SHOULD

**รายละเอียด**
วัดที่ 256 / 512 / 1024 MB ผ่าน parameter `MemorySize` แล้วคำนวณ duration × memory = GB-s ต่อ 1,000 request

**Definition of Done**
- [ ] ตาราง latency และ cost ต่อ memory
- [ ] เลือกค่าที่ใช้จริงพร้อมเหตุผล

### [#126](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/126) · [V6][Testing] After measurement, before–after comparison and cost model

**ความสำคัญ:** MUST

**รายละเอียด**
- เปรียบเทียบ baseline → esbuild → cache → memory บน environment, dataset และวันเดียวกัน
- cost model รายเดือนที่ปริมาณใช้งานคาดการณ์: Lambda, API Gateway, RDS, S3, CloudWatch, Secrets Manager

**Definition of Done**
- [ ] ตาราง before–after ที่ทุกตัวเลขลิงก์ไปไฟล์ผลดิบ
- [ ] ตีความตรงไปตรงมา รวมถึงขั้นที่ไม่ช่วย
- [ ] cost model + สิ่งที่ยังไม่ได้ยืนยัน

### [#127](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/127) · [V6][Docs] V6 architecture and performance/cost report in Thai

**ความสำคัญ:** MUST

**Definition of Done**
- [ ] `document/v6/architecture-v6.md` (ภาษาไทย) มี critical path, workload, baseline, bottleneck, การเปลี่ยนแปลง, before–after, cost, ADR และบทเรียน

## V7 — Integrated System

| ID | Title | ความสำคัญ | ขึ้นกับ |
|---|---|---|---|
| [#128](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/128) | [V7][Backend] Usage events and statistics API (FR9) | MUST | #114 |
| [#129](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/129) | [V7][Frontend] Usage statistics page (FR9) | MUST | #128 |
| [#130](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/130) | [V7][Infra] Scheduled retention purge with an EventBridge rule | SHOULD | #128, #116 |
| [#131](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/131) | [V7][Database] Least-privilege database role for the API | SHOULD | #114 |
| [#132](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/132) | [V7][Frontend] Move inline scripts to files and add a Content Security Policy | SHOULD | — |
| [#133](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/133) | [V7][Testing] End-to-end and access-control matrix on the IaC environment | MUST | #117 |
| [#134](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/134) | [V7][Testing] Failure tests and restore drill | MUST | #115, #133 |
| [#135](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/135) | [V7][Docs] V7 architecture, ADR index and Well-Architected review | MUST | #134 |
| [#136](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/136) | [V7][Infra] Decommission the manual V4 environment | MUST | #133 |
| [#137](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/137) | [V7][Docs] Final report, evidence index and presentation material | MUST | #135 |
| [#138](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/138) | [V7][Testing] Real user feedback records | MUST | — |

### [#128](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/128) · [V7][Backend] Usage events and statistics API (FR9)

**ความสำคัญ:** MUST

**รายละเอียด**
- migration `usage_events`: event_type, role, curriculum_code, query_norm, outcome, occurred_at
  - **ไม่เก็บอีเมลหรือรหัสนักศึกษา**
- บันทึกแบบ non-blocking จาก `api.ts` ถ้าบันทึกพลาดไม่ทำให้ request ล้ม
  - `catalog_view`, `qa_search`, `question_submitted`, `graduation_check`
- `GET /stats/summary?days=30` สำหรับ coordinator และ staff ให้ข้อมูล:
  - จำนวนตามประเภทต่อวัน
  - คำค้นยอดนิยม
  - สัดส่วน verdict
  - การใช้งานตาม role
  - ความสดของข้อมูลทะเบียน

**Definition of Done**
- [ ] unit test การ normalise คำค้น และสิทธิ์ (student ได้ 403)
- [ ] latency ที่เพิ่มจากการบันทึกวัดได้ (ดูจาก log)
- [ ] route ใหม่อยู่ทั้งใน template และ `api.ts` (routes-parity test ผ่าน)

### [#129](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/129) · [V7][Frontend] Usage statistics page (FR9)

**ความสำคัญ:** MUST

**รายละเอียด**
- `stats.html`: กราฟแท่งด้วย CSS ไม่ใช้ library เลือกช่วง 7/30/90 วัน
- เมนูแสดงเฉพาะ coordinator และ staff

**Definition of Done**
- [ ] หน้าใช้งานได้ทั้ง desktop และ 375 px
- [ ] screenshot ข้อมูลจากการใช้งานจริงบน AWS (E28)

### [#130](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/130) · [V7][Infra] Scheduled retention purge with an EventBridge rule

**ความสำคัญ:** SHOULD

**รายละเอียด**
- SAM `Schedule` event (EventBridge rule ไม่ใช่ Scheduler) เรียก `db-admin purge-usage` ทุกสัปดาห์
- ลบ `usage_events` ที่เก่ากว่า 180 วัน

**Definition of Done**
- [ ] rule อยู่ใน template
- [ ] invoke ทดสอบ 1 ครั้งแล้วเห็นผลใน log

### [#131](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/131) · [V7][Database] Least-privilege database role for the API

**ความสำคัญ:** SHOULD

**รายละเอียด**
- migration สร้าง role `app_api`
  - DML เฉพาะตารางที่ API ใช้
  - ไม่มี DDL
  - INSERT/SELECT เท่านั้นบน `curriculum_edit_log`
- Lambda `api` เชื่อมต่อด้วย `app_api` (password ใน secret แยก) ส่วน `db-admin` ใช้ master

**Definition of Done**
- [ ] ระบบทำงานครบด้วย `app_api`
- [ ] หลักฐานว่า `app_api` สร้างตาราง, `DROP` หรือแก้ audit log ไม่ได้ (E26)

### [#132](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/132) · [V7][Frontend] Move inline scripts to files and add a Content Security Policy

**ความสำคัญ:** SHOULD

**รายละเอียด**
- ย้าย `<script type="module">` ในทุกหน้าไปไฟล์ `frontend/pages/*.js`
- ใส่ CSP `<meta>` ที่อนุญาตเฉพาะ self, cdnjs, Google Fonts, Cognito domain และ API

**Definition of Done**
- [ ] ไม่มี CSP violation ใน console ทุกหน้า ทั้ง local และบน AWS

### [#133](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/133) · [V7][Testing] End-to-end and access-control matrix on the IaC environment

**ความสำคัญ:** MUST

**รายละเอียด**
- `scripts/e2e-roles.sh` ทดสอบทุก route × 5 บทบาท (guest, student, instructor, staff, coordinator) + token เสีย หรือไม่มี token
- ไล่ TC1/TC2 ใน browser พร้อม screenshot

**Definition of Done**
- [ ] ผลตาม matrix ทุกช่อง (200/401/403/404 ตามที่คาด)
- [ ] screenshot TC1, TC2, import, editor, stats (E21, E22)

### [#134](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/134) · [V7][Testing] Failure tests and restore drill

**ความสำคัญ:** MUST

**รายละเอียด**
- **Failure tests:**
  - (1) หยุด RDS → `/health` 503, หน้าสาธารณะแสดงข้อมูล cache, alarm ส่งอีเมล
  - (2) โหลดเกิน throttle → 429
  - (3) import ไฟล์เสีย/บางส่วน → ไม่ทับข้อมูลเดิม
- **Restore drill:**
  1. เขียน marker row
  2. snapshot
  3. เขียน marker อีกแถว
  4. update `g12-data` ด้วย `SnapshotIdentifier`
  5. วัด RTO และ RPO

**Definition of Done**
- [ ] หลักฐานทุกข้ออยู่ใน `evidence/v7/` (E23–E25, E27)
- [ ] เขียนผลจริงและข้อจำกัด

### [#135](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/135) · [V7][Docs] V7 architecture, ADR index and Well-Architected review

**ความสำคัญ:** MUST

**รายละเอียด**

`document/v7/architecture-v7.md` (ภาษาไทย) มี:
- diagram V7: components, data flow, trust boundaries
- sequence ของ critical user journey
- ADR index V1–V7
- WA review 6 pillars ที่ทุกข้อชี้ไปหลักฐาน
- เลือก Strongest Pillar

อัปเดต ER diagram ให้ตรงสิ่งที่สร้างจริง และทำ draw.io ถ้ามีเวลา

**Definition of Done**
- [ ] Mermaid render ได้
- [ ] ทุก claim มี Evidence ID

### [#136](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/136) · [V7][Infra] Decommission the manual V4 environment

**ความสำคัญ:** MUST

**รายละเอียด**
หลังระบบ IaC ผ่าน #133:
- ลบทรัพยากรที่สร้างมือใน V4 (Lambda, HTTP API, RDS เดิม (เก็บ final snapshot), Cognito pool เดิม)
- เปลี่ยน bucket เดิมเป็น redirect หรือหน้าแจ้งย้าย
- ลดค่าใช้จ่ายและ drift

**Definition of Done**
- [ ] รายการทรัพยากรที่ลบ และสิ่งที่เก็บไว้
- [ ] ไม่มีค่าใช้จ่าย RDS ซ้อน 2 instance

### [#137](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/137) · [V7][Docs] Final report, evidence index and presentation material

**ความสำคัญ:** MUST

**รายละเอียด**
- Final Report PDF ≤ 15 หน้า ตามโครงใน `document/final/report-outline.md`
- Evidence Index ครบ
- README ภาษาไทย
- AI Usage Declaration
- สำหรับ 4 ธ.ค.: Architecture Snapshot, Strongest Pillar, Evidence Station (QR) และ Pitch 90 วินาที

**Definition of Done**
- [ ] checklist ใน `document/final/final-requirements.md` ผ่านทุกข้อ
- [ ] ส่งก่อน 3 ธ.ค. 23:59

### [#138](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/138) · [V7][Testing] Real user feedback records

**ความสำคัญ:** MUST

**รายละเอียด**
- รายงานต้องมี feedback ผู้ใช้จริงจาก V4 และสิ่งที่นำไปปรับ แต่ผลใน `document/v4/user-testing-v4.md` ยังว่าง
- ให้หาบันทึกจริง (แบบสังเกต แชต แบบฟอร์ม) หรือทดสอบกับผู้ใช้จริงอย่างน้อย 3 คนจาก 2 บทบาทบนระบบ V7

**Definition of Done**
- [ ] ตารางผลจริง (ผู้ทดสอบ บทบาท วันที่ ผลแต่ละ task ปัญหาที่พบ)
- [ ] สิ่งที่แก้ลิงก์ไป issue หรือ commit
- [ ] ถ้าไม่มีบันทึกจริง ให้เขียนตามจริงในรายงาน
