# Issues V4–V7

กลุ่ม 12 · CS361 Cloud-based Software Architecting · ระบบข้อมูลหลักสูตรและตรวจสอบการสำเร็จการศึกษา

ไฟล์นี้คือ backlog ของ issue V4–V7 ทุก issue มีบน GitHub ด้วย (repo `Autthapinyakn/Group12-CS361-Project`)

- **V4:** หัวข้อแต่ละข้อมีลิงก์ไปยัง issue #67–#109 ส่วน V4-44 – V4-51 (การแก้จาก review) ไม่ได้สร้างบน GitHub
- **V5–V7:** หัวข้อแต่ละข้อมีลิงก์ไปยัง issue #113–#138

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

# V4 — Graduation Verification & External Data (ส่ง 2 พ.ย. 2569)

> **หมายเหตุ (V5):** ไฟล์ `db/*.sql` ที่อ้างใน issue V4 ย้ายไปเป็น `db/migrations/0001–0005` แล้วตั้งแต่ V5 (#114) ชื่อ issue คงภาษาอังกฤษตามที่สร้างบน GitHub

| ID | Title | ความสำคัญ | ขึ้นกับ |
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
| [#85](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/85) | [V4][Backend] Curriculum edit endpoints with optimistic locking | MUST (409 เป็น SHOULD) | #73, #80 |
| [#86](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/86) | [V4][Backend] Curriculum change history endpoint | MUST | #73, #80 |
| [#87](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/87) | [V4][Backend] Q&A search and question submission | MUST | #77, #79 |
| [#88](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/88) | [V4][Infra] Lambda in the VPC: LabRole, environment, security groups | MUST | #70, #78 |
| [#89](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/89) | [V4][Infra] HTTP API routes, JWT authorizer, throttling, CORS | MUST | #69, #88 |
| [#90](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/90) | [V4][Infra] CloudWatch alarms with SNS email | SHOULD | #88, #89 |
| [#91](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/91) | [V4][Frontend] Design system and shared layout | MUST | — |
| [#92](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/92) | [V4][Frontend] Shared client modules: config, API client, auth, audit renderer | MUST (retry/fallback เป็น SHOULD) | #69, #91 |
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

**ความสำคัญ:** MUST

**รายละเอียด**
design ของ V4 ใช้บริการที่ยังไม่เคยลองใน Learner Lab ของเรา ได้แก่ Cognito Hosted UI พร้อม group, JWT authorizer ของ HTTP API และ Lambda ใน VPC และยังไม่รู้แน่ชัดว่า V3 ทิ้งอะไรไว้ที่ยังรันอยู่ session แรกของ lab จึงพิสูจน์ว่าแต่ละบริการใช้งานได้ภายใต้ `LabRole` และบันทึกสิ่งที่มีอยู่แล้ว เพื่อใช้ซ้ำแทนการสร้างใหม่ ถ้าบริการใดใช้ไม่ได้ design ต้องเปลี่ยน ทุก ADR ของ V4 จึงระบุทางสำรองไว้ issue นี้จึงต้องทำก่อน

**Issue ที่เกี่ยวข้อง**
- ต้องทำก่อน #68, #69, #70, #71, #88 และ #89
- ผลที่ได้ใส่ในส่วน "ข้อเท็จจริงของ Learner Lab" ของ #108

**Definition of Done**
- [ ] บันทึก inventory เป็น "Step 0" ของคู่มือ deploy แต่ละรายการระบุว่าใช้ซ้ำ แทนที่ หรือลบ:
  - API Gateway: ชนิด API และ stage
  - Lambda: function และ runtime
  - RDS: instance class, engine version, public access, การตั้งค่า backup
  - Cognito user pool
  - S3 bucket
- [ ] Cognito: สร้าง user pool ทดลองที่มี 1 group และ Hosted UI domain โดยไม่มี SMS หรือ MFA ได้ ผู้ใช้ทดสอบ login ผ่าน Hosted UI ด้วย PKCE และ authorization code ไปถึง callback แบบ HTTPS
- [ ] ID token จาก pool นั้นมี `email`, `email_verified` และ `cognito:groups`
- [ ] HTTP API ที่มี JWT authorizer ของ pool นั้นตอบ 401 เมื่อไม่มี token และ 200 เมื่อ token ถูกต้อง
- [ ] Lambda ที่ต่อกับ VPC (LabRole, subnet ของ VPC, security group ของตัวเอง) เชื่อม RDS ผ่าน TLS และคืนผลของ `SELECT 1`
- [ ] หลัง **End Lab** บันทึกสิ่งต่อไปนี้สำหรับแผนค่าใช้จ่าย:
  - API ยังตอบ `GET /health` หรือไม่
  - RDS ยังรันอยู่หรือไม่
- [ ] บันทึกยอดเครดิตและค่าใช้จ่ายพร้อมวันที่ (ค่าใช้จ่ายอาจแสดงช้าได้ถึง 8 ชั่วโมง)
- [ ] ทุกการตรวจที่ไม่ผ่านมีบันทึกพร้อมทางสำรองที่เลือก เช่น ใช้ REST API กับ Cognito authorizer ถ้า JWT authorizer ของ HTTP API ใช้ไม่ได้

### [#68](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/68) · [V4][Infra] Serve the frontend over HTTPS from the S3 REST endpoint

**ความสำคัญ:** MUST

**รายละเอียด**
เว็บ V3 ใช้ S3 website endpoint ที่รองรับแค่ HTTP ทำให้ติด 2 เรื่อง:
- Cognito Hosted UI ต้องการ callback แบบ HTTPS ยกเว้น `localhost` เท่านั้น
- เบราว์เซอร์เปิดให้ใช้ `crypto.subtle` ที่ PKCE ต้องใช้เฉพาะใน secure context

Learner Lab ไม่มี CloudFront จึงเสิร์ฟ bucket เดิมผ่าน S3 REST endpoint แทน: `https://<bucket>.s3.us-east-1.amazonaws.com/<page>.html`

Trade-off ที่ยอมรับใน ADR ของ V4:
- ไม่มี index document ทุกลิงก์ต้องระบุชื่อไฟล์
- ไม่มี edge cache
- ใส่ response header เองไม่ได้
- bucket ต้องเปิดให้อ่าน object ของเว็บแบบสาธารณะ

**Issue ที่เกี่ยวข้อง**
- ขึ้นกับ #67
- ต้องทำก่อน #69 (callback URL) และการ deploy ของทุก issue ฝั่ง frontend

**Definition of Done**
- [ ] ชื่อ bucket ไม่มีจุด เพราะชื่อที่มีจุดทำให้ TLS certificate ของ `*.s3.amazonaws.com` ใช้ไม่ได้
- [ ] bucket policy อนุญาต `s3:GetObject` แบบสาธารณะเฉพาะ object ของเว็บ (ไม่มี list ไม่มี write) และเปลี่ยน Block Public Access เท่าที่จำเป็นที่สุด พร้อมบันทึกไว้
- [ ] `https://<bucket>.s3.us-east-1.amazonaws.com/login.html` โหลดผ่าน HTTPS โดยไม่มีคำเตือน mixed content และใน console `window.isSecureContext === true` และมี `crypto.subtle`
- [ ] HTML, CSS, JS และรูปภาพมี `Content-Type` ถูกต้อง (ตรวจใน DevTools → Network)
- [ ] ทุกลิงก์ภายในชี้ไปที่ไฟล์ `*.html` ที่ระบุชัด
- [ ] บันทึก URL ของเว็บแบบ HTTPS ใน #108 และใช้เป็น Cognito callback ใน #69
- [ ] ปิด HTTP website endpoint เดิม หรือบันทึกว่าไม่ได้ใช้แล้ว

### [#69](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/69) · [V4][Infra] Cognito user pool: four groups, Hosted UI client with PKCE, tester accounts

**ความสำคัญ:** MUST

**รายละเอียด**
ใช้ user pool ของ V3 ซ้ำถ้า #67 แสดงว่าเหมาะ ไม่เช่นนั้นสร้างใหม่

- **Group:** `student`, `instructor`, `staff`, `coordinator` โดย `staff` เป็นของใหม่ V3 ไม่มีบทบาท staff
- **App client:**
  - public client ไม่มี secret
  - authorization code grant พร้อม PKCE
  - scope `openid email profile`
  - callback และ sign-out URL: เว็บ HTTPS จาก #68 และ URL dev บน localhost
- **บัญชี:**
  - ปิด self sign-up ให้ admin สร้างบัญชี
  - ระบุผู้ใช้ด้วยอีเมลที่ยืนยันแล้ว ซึ่งจับคู่กับรายชื่อจากสำนักทะเบียน (`students.email` และ `students.advisor_email`)
- **ไม่มี SMS และ MFA:** ใน Learner Lab การเปิดใช้ทำให้ Cognito พยายามสร้าง IAM role

endpoint login, register และ refresh ที่เสนอใน #42 ไม่จำเป็น Hosted UI จัดการ login และเบราว์เซอร์ refresh token กับ token endpoint ของ Cognito เอง

**Issue ที่เกี่ยวข้อง**
- ขึ้นกับ #67 และ #68
- ต้องทำก่อน #89 และ #92
- แทนที่ #42 (ร่วมกับ #80 และ #92) และเกี่ยวกับ #47 (pool ของ V3, ปิดแล้ว)

**Definition of Done**
- [ ] มี group `student`, `instructor`, `staff` และ `coordinator` ชื่อตัวเล็กตรงตามนี้ทุกตัว
- [ ] App client:
  - ไม่มี secret
  - อนุญาตเฉพาะ authorization code grant
  - callback และ sign-out URL มีแค่ S3 HTTPS URL และ `http://localhost:<port>`
- [ ] ปิด self sign-up, ปิด MFA, อีเมลเป็น attribute ที่บังคับและต้องยืนยัน
- [ ] มีบัญชีทดสอบบทบาทละ 1 บัญชี และบัญชีที่อยู่ 2 group อีก 1 บัญชี (เช่น `coordinator` + `instructor`) ทุกบัญชี login ผ่าน Hosted UI ได้ และ ID token ที่ decode แล้วมี `cognito:groups` ตามที่คาด
- [ ] บัญชีของผู้ทดสอบใน #106 ใช้อีเมลจริงของผู้ทดสอบ และใส่อีเมลเดียวกันในสำเนารายชื่อ #76 ที่อยู่ในเครื่องและ gitignore ไว้ (`email` หรือ `advisor_email`) ห้าม commit อีเมลจริง
- [ ] บันทึก user pool ID, app client ID, Hosted UI domain และ region สำหรับ `frontend/config.js` และ authorizer ของ API (#89)
- [ ] ปิด #42 พร้อม comment ชี้มาที่นี่

### [#70](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/70) · [V4][Infra] RDS PostgreSQL: network access, TLS, backups and PITR

**ความสำคัญ:** MUST

**รายละเอียด**
ใน V4 RDS ยังเป็น publicly accessible เพราะต้องใช้ DBeaver ตลอดสัปดาห์เพื่อโหลด requirement mapping และข้อมูลทดสอบ จึงชดเชยด้วยการล็อกดังนี้:
- security group รับเฉพาะ security group ของ Lambda และ IP ของผู้พัฒนา
- บังคับ TLS
- เปิด automated backup ซึ่งทำให้มี point-in-time recovery (PITR)
- เก็บ `pg_dump` รายสัปดาห์ไว้นอก AWS เพราะเครดิตหมดแล้วบัญชีทั้งบัญชีถูกล้าง

instance เป็น single-AZ เพราะ Learner Lab ไม่รองรับ Multi-AZ และ V5 ทำให้ RDS เป็น private (#115)

**Issue ที่เกี่ยวข้อง**
- ขึ้นกับ #67
- ต้องทำก่อน #88
- ถูกแทนที่ใน V5 โดย #115

**Definition of Done**
- [ ] inbound rule ของ security group อนุญาต TCP 5432 เฉพาะจาก security group ของ Lambda และ `/32` ของผู้พัฒนา 1 รายการ ไม่มี rule `0.0.0.0/0`
- [ ] บังคับ TLS:
  - ตั้ง `rds.force_ssl = 1` ใน custom parameter group
  - การเชื่อมต่อ `psql` แบบไม่มี TLS ถูกปฏิเสธ
  - Lambda เชื่อมต่อด้วย RDS CA bundle และ `rejectUnauthorized: true`
- [ ] เปิด automated backup เก็บ 7 วัน และ console แสดง latest restorable time
- [ ] ทำ `pg_dump -Fc` แล้วเก็บไว้นอกบัญชี AWS และมีขั้นตอนใน #108
- [ ] instance class เป็น micro หรือ small, single-AZ, ปิด Enhanced Monitoring และจำกัด storage autoscaling
- [ ] master password อยู่เฉพาะใน environment ของ Lambda (เข้ารหัสขณะเก็บ) และ password manager ของผู้พัฒนา ห้าม commit
- [ ] ระบุเป้าหมาย RTO และ RPO:
  - RPO ภายในบัญชี: ประมาณ 5 นาที (PITR)
  - RPO หลังบัญชีถูกล้าง: ไม่เกิน 7 วัน (dump รายสัปดาห์)
- [ ] บันทึกขั้นตอน stop/start รวมถึงข้อที่ว่า instance ที่หยุดไว้จะเปิดเองหลัง 7 วัน

### [#71](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/71) · [V4][Docs] Architecture V4 with ADRs

**ความสำคัญ:** MUST

**รายละเอียด**
เขียน `document/v4/architecture-v4.md` ก่อนเขียนโค้ด เพราะเป็นตัวกำหนดการตัดสินใจที่ implementation ต้องทำตาม ประกอบด้วย:
- architecture diagram
- คำอธิบาย component
- data flow หลัก
- ข้อจำกัดของ Learner Lab
- ประมาณการค่าใช้จ่าย
- ADR 12 ข้อที่ตกลงในแผน แต่ละข้อมีทางเลือกและ trade-off

**Issue ที่เกี่ยวข้อง**
- ขึ้นกับ #67
- ต้องทำก่อน #72
- เอกสาร architecture V5–V7 (#120, #127, #135) ต่อยอดจากเอกสารนี้

**Definition of Done**
- [ ] Mermaid diagram แสดงผลบน GitHub ได้
- [ ] ADR ทุกข้อมีบริบท การตัดสินใจ ทางเลือกอย่างน้อย 2 ทาง trade-off และผลที่ตามมา มีทั้งหมด 12 ข้อ:
  1. HTTPS บน S3 โดยไม่มี CloudFront
  2. แลกเปลี่ยนข้อมูลทะเบียนเป็น batch CSV
  3. ผลตรวจจาก snapshot ล่าสุด 3 สถานะพร้อม `dataStatus`
  4. HTTP API พร้อม JWT authorizer
  5. Lambda เดียวพร้อม router ภายใน
  6. การเข้าถึง RDS ใน V4
  7. ไม่มี Multi-AZ
  8. การจัดการ password ของ DB
  9. ระบุตัวตนด้วยอีเมลที่ยืนยันแล้ว
  10. Q&A โดยไม่ใช้ LLM
  11. Audit ด้วย trigger และ optimistic locking
  12. ความพร้อมใช้งานฝั่ง client
- [ ] มี data flow ของ login, TC1, TC2, การนำเข้าข้อมูลทะเบียน และการแก้หลักสูตรพร้อมแถว audit
- [ ] มีข้อจำกัดของ Learner Lab และประมาณการค่าใช้จ่ายรายเดือน
- [ ] ทุก component ใน diagram โยงกับ issue ในไฟล์นี้อย่างน้อย 1 ข้อ

### [#72](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/72) · [V4][Docs] ER diagram V1–V7

**ความสำคัญ:** MUST

**รายละเอียด**
Mermaid ER diagram ภาพเดียวแสดงการเติบโตของ schema จาก V1 ถึง V7 เพื่ออธิบายการเปลี่ยนแปลงข้อมูลของแต่ละเวอร์ชัน V1 ไม่มีฐานข้อมูล V2 เพิ่มตารางหลักสูตร V3 เพิ่ม users และ edit log V4 เพิ่มนักศึกษา ข้อมูลทะเบียน เกณฑ์จบ และ Q&A ตารางที่วางแผนไว้ตอนนั้นคือ `schema_migrations` (V5), `graduation_results` (V6) และ `usage_events` (V7) (ภายหลัง `graduation_results` ถูกเลื่อนเป็น future work)

**Issue ที่เกี่ยวข้อง**
- ขึ้นกับ #71
- ต้องทำก่อน #73
- อัปเดตภายหลังโดย #120, #127 และ #135

**Definition of Done**
- [ ] มี `document/er/er-diagram-v1-v7.mmd` และ `document/er/er-diagram.md`
- [ ] ทุก entity ระบุเวอร์ชันที่เพิ่ม และทำเครื่องหมายคอลัมน์ที่ V4 เปลี่ยนในตารางเดิม
- [ ] ชื่อตารางและคอลัมน์ตรงกับ `db/migration_v4.sql` ทุกตัว และตรวจอีกครั้งหลัง merge #73
- [ ] แสดงตาราง V5–V7 ที่วางแผนไว้ และทำเครื่องหมายว่าเป็นแผน
- [ ] diagram แสดงผลบน GitHub ได้

### [#73](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/73) · [V4][Database] Migration V4: registrar data, requirements, Q&A, audit

**ความสำคัญ:** MUST

**รายละเอียด**
`db/migration_v4.sql` รันหลัง `schema_v3.sql` และ `seed_curricula.sql` เป็น idempotent และรันใน transaction เดียว เพิ่ม:
- **กฎการจบระดับหลักสูตร:** `min_total_credits`, `min_gpax`, `max_regular_semesters`, `requirements_source`
- **Optimistic locking:** คอลัมน์ `version` และ `updated_at`
- **Users:** `CHECK` ของบทบาทที่รวม `staff` และอีเมลตัวเล็กแบบ unique (DoD ของ #52 กำหนด role check ไว้แต่ไม่เคยมีจริง)
- **ตารางทะเบียน:** `registrar_import_batches`, `students` ใช้ `student_code` เป็น key และ `student_course_records` V3 ใช้ `user_id` เป็น key ทำให้ไม่มีข้อมูลทะเบียนได้ก่อนนักศึกษา login ตาราง V3 จึงเก็บไว้เป็น `students_v3_legacy`
- **Tree เกณฑ์จบ:** `grad_requirement_categories` และ `grad_requirement_courses` วิชาหนึ่งอยู่ได้หลายหมวด
- **ตาราง Q&A:** `faq_entries` และ `questions`
- **Audit:** trigger บน 7 ตารางหลักสูตรเขียนลง `curriculum_edit_log` ซึ่งเป็น append-only แล้ว ผู้แก้มาจาก `set_config('app.actor_*')`

`docker-compose.yml` มี Postgres บนเครื่องสำหรับพัฒนา

**Issue ที่เกี่ยวข้อง**
- ขึ้นกับ #72
- ต้องทำก่อน #75, #77, #82, #85 และ #86
- ปิดช่องว่างของ #52 (ปิดแล้ว)

**Definition of Done**
- [ ] migration รันได้ไม่มี error บน Postgres ใหม่ในเครื่อง (`docker compose up -d db`) หลัง `schema_v3.sql` และ `seed_curricula.sql` และรันครั้งที่ 2 ไม่เปลี่ยนอะไร
- [ ] migration รันบน RDS ได้ และ endpoint V2/V3 เดิมคืนข้อมูลเหมือนเดิม
- [ ] insert `users.role = 'admin'` ไม่ผ่าน `CHECK` แต่ `'staff'` ผ่าน
- [ ] รายการเรียนที่เกรด `X` หรือภาค `4` ถูกปฏิเสธ
- [ ] `UPDATE`, `DELETE` และ `TRUNCATE` บน `curriculum_edit_log` error ทั้งหมด แม้เป็น master user
- [ ] แถว audit บันทึก source:
  - แก้รายวิชาใน DBeaver เขียน log ที่มี `source = 'db'`
  - การแก้เดียวกันใน transaction ที่ตั้ง `app.actor_email` เขียน `source = 'api'` พร้อมอีเมลนั้น
- [ ] update ที่เปลี่ยนแค่ `version` หรือ `updated_at` ไม่เขียน log
- [ ] `schema_v3.sql` ไม่ถูกแก้ เก็บไว้เป็นประวัติ

### [#74](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/74) · [V4][Database] Fix the V3 seed: missing TU107 and AND/OR prerequisites

**ความสำคัญ:** MUST

**รายละเอียด**
bug 2 ข้อใน seed ของ V3 ที่จะทำให้การตรวจการจบผิด:
- `TU107` อยู่ในแผนการเรียน แต่ไม่เคยถูก insert ลง `courses`
- `import_workbook_edit.py` เก็บเงื่อนไขวิชาบังคับก่อนแบบ "และ" เป็น "หรือ"

แก้ที่ script แล้วสร้าง `seed_curricula.sql` ใหม่จาก script ไม่แก้ด้วยมือ

**Issue ที่เกี่ยวข้อง**
- ต้องทำก่อน #75

**Definition of Done**
- [ ] มี `TU107` ใน `courses` และปรากฏในทุกแผนที่มีวิชานี้
- [ ] เก็บวิชาบังคับก่อนถูกต้อง:
  - เงื่อนไข "และ" ใน workbook ถูกเก็บและคืนเป็นต้องผ่านทั้งหมด
  - เงื่อนไข "หรือ" คืนเป็นทางเลือก
  - สุ่มตรวจกับเอกสารหลักสูตรอย่างน้อย 5 วิชา และระบุใน PR
- [ ] `seed_curricula.sql` สร้างใหม่จาก script และรันบนฐานข้อมูลใหม่ได้ไม่มีปัญหา
- [ ] รหัสวิชาตรงกับเอกสารหลักสูตรทางการ และระบุรายการที่สุ่มตรวจใน PR

### [#75](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/75) · [V4][Database] Seed graduation requirements for applied-cs and cis-cs from the 2566 curriculum

**ความสำคัญ:** MUST

**รายละเอียด**
เขียน `db/seed_v4_requirements.sql` จากเอกสารหลักสูตร วท.บ. วิทยาการคอมพิวเตอร์ (มคอ.2 ฉบับปรับปรุง 2566 ใน `document/context/`) รายวิชามาจากหน้า 16–28 และ 107 เลขหมวดตามรูปแบบการตรวจของสำนักทะเบียนใน `document/xlsx/grad req.xlsx` ซึ่งเป็นรูปแบบที่หน้าตรวจการจบแสดง

ประเด็นหลัก:
- **วิชาหนึ่งอยู่ได้หลายหมวด** หมวด 2.1 จึงต้องการ 48 หน่วยกิตทั้งที่หมวดย่อยรวมกันได้ 54 เพราะบางวิชานับเป็นทั้งวิชาแกนและวิชาเฉพาะด้าน
- **กฎระดับหลักสูตร:**
  - อย่างน้อย 123 หน่วยกิต
  - GPAX อย่างน้อย 2.00
  - ไม่เกิน 16 ภาคการศึกษาปกติ
  - ไม่มีหนี้ค้าง
  - สถานภาพปกติ
- **กฎเกรด** เก็บใน `rule` JSONB:
  - CS101, CS102 และ CS111 ต้องได้ C ขึ้นไปทุกวิชา
  - ค่าเฉลี่ยของ 8 วิชาในหมวด 2.1.1 ต้องอย่างน้อย 2.00
- **หมวด 2.1.3** ขึ้นกับแผนของนักศึกษา: โครงงาน (CS303 + CS403) หรือสหกิจ (CS304 + CS404)
- **วิชาเลือกเสรี (หมวด 3)** เป็น catch-all
- **วิชาโท (4.x)** เป็นทางเลือก แสดงแค่ความคืบหน้า
- **`cnc`** (หลักสูตร 2568) ไม่อยู่ในเอกสารนี้ จึงไม่มีแถวเกณฑ์จบ

**Issue ที่เกี่ยวข้อง**
- ขึ้นกับ #73 และ #74
- ต้องทำก่อน #76, #81 และ #84
- รองรับ FR1 และ FR4

**Definition of Done**
- [ ] ทั้งสองสาขามี tree หมวดพร้อมหน่วยกิตขั้นต่ำดังนี้:
  - ศึกษาทั่วไป: 1, 1.1–1.5 และ 1.4.1
  - วิชาเฉพาะ: 2, 2.1, 2.1.1, 2.1.2, 2.1.3 (2.1.3.1 และ 2.1.3.2 ตามแผน), 2.2 และ 2.3
  - เลือกเสรี: 3
  - วิชาโท: 4.x
- [ ] การจับคู่วิชารวมความต่างระหว่างสาขา:
  - 2.1.2: CS233 สำหรับ applied-cs, CS221 สำหรับ cis-cs
  - 2.2: รายวิชาต่างกันแต่ละสาขา
  - วิชาโท: แบบแยกตามสาขา
- [ ] ทั้งสองสาขามี `curricula` ที่ `min_total_credits = 123`, `min_gpax = 2.00`, `max_regular_semesters = 16` และ `requirements_source` ระบุเอกสารและเลขหน้า
- [ ] รัน seed 2 ครั้งไม่เกิดแถวซ้ำ
- [ ] query หาวิชาที่อยู่มากกว่า 1 หมวดคืนผลซ้อนที่คาดไว้ และ PR แสดงผลนั้น
- [ ] รหัสวิชาที่จับคู่ทุกตัวมีอยู่ใน `courses` (query หาแถวกำพร้าได้ 0 แถว)
- [ ] `cnc` ไม่มีแถวเกณฑ์จบ และ header ของ seed บอกเหตุผล

### [#76](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/76) · [V4][Database] Synthetic registrar CSV files for TC1 and TC2

**ความสำคัญ:** MUST

**รายละเอียด**
ไม่มีข้อมูลหรือ API ทะเบียนจริง จึงเตรียมไฟล์ทะเบียนสังเคราะห์ตามรูปแบบที่ #82 รับ ครอบคลุมทุกเส้นทางของผลตรวจในทั้งสองสาขา:
- จบได้
- หน่วยกิตขาด 1 หมวด
- CS101, CS102 หรือ CS111 ต่ำกว่า C
- ค่าเฉลี่ย 8 วิชาแกนต่ำกว่า 2.00
- เกรด I หรือ IP ที่ยังรอผล
- ภาคที่ขาด
- ไม่มีข้อมูลการเรียนเลย
- `cnc` ที่ไม่มีเกณฑ์จบ
- หนี้ค้าง
- เกิน 16 ภาคปกติ

มีอาจารย์ที่ปรึกษาที่มี advisee อย่างน้อย 2 คน และนักศึกษาของอาจารย์อีกคน (สำหรับ test 403) ห้าม commit อีเมลจริงของผู้ทดสอบ ให้ใช้สำเนาในเครื่องที่ gitignore ไว้แทนอีเมล placeholder ก่อนอัปโหลด

**Issue ที่เกี่ยวข้อง**
- ขึ้นกับ #75
- ใช้โดย #82, #102, #104 และ #106
- รองรับ TC1 และ TC2

**Definition of Done**
- [ ] ไฟล์อยู่ใน `db/sample-registrar/` และ README ระบุรหัสนักศึกษาแต่ละคนพร้อมกรณี ผลที่คาด และ check ที่คาดว่าไม่ผ่าน
- [ ] ทุกกรณีข้างบนมีในสาขาใดสาขาหนึ่งอย่างน้อย และกรณีจบได้มีทั้งสองสาขา
- [ ] บันทึกรูปแบบไฟล์ (คอลัมน์, UTF-8, header, ภาคของข้อมูล) และตัวนำเข้ารับไฟล์ปกติได้โดยไม่มี error รายแถว
- [ ] มีไฟล์เสียอย่างน้อย 1 ไฟล์สำหรับ #104: header ผิด เกรดไม่ถูกต้อง หรือแถวซ้ำ
- [ ] ไม่มีข้อมูลส่วนบุคคลจริง อีเมล placeholder ใช้โดเมนสงวน `example.com`
- [ ] ผลที่คาดใน README ตรงกับผลของ engine (ตรวจใน #102)

> **หมายเหตุ:** ต่อมา V4-48 ตัดนักศึกษา `cnc` (6809650019) ออกจากไฟล์ตัวอย่าง กรณีหลักสูตรที่ไม่มีเกณฑ์ยังมี unit test ครอบคลุม

### [#77](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/77) · [V4][Database] FAQ seed from the curriculum document

**ความสำคัญ:** MUST

**รายละเอียด**
FR2 ทำได้โดยไม่ใช้ LLM: ระบบจับคู่คำถามกับ FAQ ที่ curate ไว้และคืนวิชาที่เกี่ยวข้อง `db/seed_v4_faq.sql` เก็บรายการ FAQ ที่ตอบคำถามที่พบบ่อยจากเอกสารหลักสูตร:
- เกณฑ์การจบ
- ระยะเวลาศึกษาสูงสุด
- วิชาโท
- แผนโครงงานกับแผนสหกิจ
- วิชาบังคับก่อน
- วิชาเลือกเสรี
- GPAX
- วิธีตรวจสถานะการจบของตนเอง

คำตอบและ keyword เป็นภาษาไทยตามภาษาของ UI ส่วน comment ใน SQL เป็นภาษาอังกฤษ keyword จับคู่แบบ substring เพราะภาษาไทยไม่เว้นวรรคระหว่างคำ

**Issue ที่เกี่ยวข้อง**
- ขึ้นกับ #73
- ต้องทำก่อน #87
- การจัดการ FAQ และ workflow การตอบคำถามเลื่อนเป็น future work

**Definition of Done**
- [ ] มีรายการที่ publish แล้วอย่างน้อย 15 รายการครอบคลุมหัวข้อข้างบน แต่ละรายการมี keyword และ `link_url` ที่ชี้ไปหน้าที่มีอยู่จริง
- [ ] ทุกคำตอบที่ระบุกฎอ้างหัวข้อในเอกสารหลักสูตรที่มา
- [ ] แต่ละหัวข้อ วิธีถาม 5 แบบที่น่าจะเจอ (ระบุใน PR) คืนรายการที่ถูกต้องเป็นอันดับแรกผ่าน `GET /qa/search` (#87)
- [ ] รัน seed 2 ครั้งไม่เกิดรายการซ้ำ

### [#78](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/78) · [V4][Backend] Restructure the backend and its production build

**ความสำคัญ:** MUST

**รายละเอียด**
backend ของ V3 เป็นไฟล์แบน ๆ และ commit `.js` ที่ compile แล้วไว้ข้าง `.ts` `lambda.zip` ใหญ่ 11 MB เพราะรวม `typescript` และ `tsc.exe` การจัดโครงสร้างใหม่:
- ย้ายโค้ดไป `backend/src/` (`lib/`, `domain/`, `providers/`, `functions/api.ts`)
- build ด้วย `tsc` ไปที่ `backend/dist/`
- package เฉพาะ production dependencies

คงการแก้ใน `postgresCourseProvider.ts` ที่ยังไม่ได้ commit ไว้: ตรวจ RDS CA และจำกัด pool `dev/server.ts` บนเครื่องจำลอง event ของ HTTP API โดยใช้ claim จาก dev token และไม่ถูก package จงใจเลื่อน esbuild ไปทำใน V6 เพื่อให้ V6 มีการเปรียบเทียบก่อน–หลัง

**Issue ที่เกี่ยวข้อง**
- ต้องทำก่อน #79, #81 และ #88
- ขนาด package ที่บันทึกที่นี่เป็น baseline ของ V6 (#123)

**Definition of Done**
- [ ] `npm ci` แล้ว `npm run typecheck`, `npm run build`, `npm test` และ `npm run package` สำเร็จทั้งหมดบน checkout ใหม่
- [ ] zip มีแค่ `dist/` และ `node_modules` ของ production: ไม่มี `typescript` ไม่มี source `.ts` ไม่มี binary `tsc` และบันทึกขนาดไว้
- [ ] ไม่ commit ไฟล์ `.js` ที่ compile แล้วอีก `.gitignore` ครอบคลุม `backend/dist/`, `*.zip` และ `install.cmd`
- [ ] การตรวจ RDS CA (`rejectUnauthorized: true`) และ pool `max: 1` ยังอยู่หลังย้าย
- [ ] `npm run dev` เสิร์ฟทุก route บนเครื่องกับ Postgres ใน Docker เลือกบทบาทด้วย dev token และ dev server ไม่อยู่ใน zip
- [ ] route เดิมคืน JSON เหมือนเดิม: `/courses`, `/courses/{id}`, `/curricula`, `/curriculum/{curriculumId}` และ `/curriculum/{curriculumId}/electives`

### [#79](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/79) · [V4][Backend] HTTP layer: health check, CORS allow-list, input validation, error model

**ความสำคัญ:** MUST

**รายละเอียด**
module เดียวดูแลเรื่อง HTTP ของทุก route:
- สร้าง response
- CORS โดยใช้ origin จาก environment variable `ALLOWED_ORIGINS` แทน `*`
- error model แบบ JSON `{ "error": { "code", "message", "details" } }`
- การแปลง error เป็น status code ที่เดียว: 400, 401, 403, 404, 409, 413, 503 และ 500
- helper ตรวจ input ที่ทุก route ที่รับ input ใช้

`GET /health` รายงานว่า API และฐานข้อมูลเข้าถึงได้หรือไม่ โดยไม่เปิดเผยความลับ router แยกงานตาม `event.routeKey`

**Issue ที่เกี่ยวข้อง**
- ขึ้นกับ #78
- ต้องทำก่อน #80, #84 และ #87
- แทนที่ #45

**Definition of Done**
- [ ] ทุก route ที่รับ path, query หรือ body ตรวจ input input ผิดรูปคืน 400 พร้อมรายละเอียดราย field ไม่เคยเป็น 500 หรือ stack trace (test ราย route ใน #103 และ #104)
- [ ] SQL ทั้งหมดเป็น parameterised: grep ไม่พบ SQL ที่ต่อ string จาก input ของผู้ใช้
- [ ] CORS ตอบกลับเฉพาะ origin ที่อยู่ใน `ALLOWED_ORIGINS` origin อื่นไม่ได้ header `Access-Control-Allow-Origin`
- [ ] เมื่อเข้าฐานข้อมูลไม่ได้ route ข้อมูลคืน 503 พร้อม error code คงที่ก่อน Lambda timeout และ `GET /health` รายงาน `"db": "down"`
- [ ] route ที่ไม่รู้จักคืน error JSON 404
- [ ] log ของ error มี request ID แต่ไม่มี token หรือข้อมูลส่วนบุคคล
- [ ] ปิด #45 พร้อม comment ชี้มาที่นี่

### [#80](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/80) · [V4][Backend] Authorization from Cognito JWT claims

**ความสำคัญ:** MUST

**รายละเอียด**
JWT authorizer ของ HTTP API ตรวจ signature, issuer, audience และวันหมดอายุของ token แต่ไม่ตรวจ group ดังนั้น Lambda:
- อ่าน `requestContext.authorizer.jwt.claims`
- parse `cognito:groups` ซึ่งมาได้ทั้งแบบ array หรือ string เช่น `[student instructor]`
- แปลง group เป็นบทบาท `student`, `instructor`, `staff` และ `coordinator` และ `guest` เมื่อไม่มี token
- ให้สิทธิ์เป็น union เมื่อผู้ใช้อยู่หลาย group
- ระบุผู้ใช้ด้วยอีเมลที่ยืนยันแล้ว

การตรวจบทบาททั้งหมดอยู่ใน module เดียว `GET /me` คืนตัวตนของผู้เรียกและการเชื่อมกับข้อมูลทะเบียน

**Issue ที่เกี่ยวข้อง**
- ขึ้นกับ #79
- ต้องทำก่อน #82, #83, #85 และ #86
- แทนที่ #42 (ฝั่ง server ร่วมกับ #69 และ #92)

**Definition of Done**
- [ ] การ parse group รองรับ claim ที่ไม่มี, array, string คั่นด้วยช่องว่าง, string ในวงเล็บ และ group ที่ไม่รู้จัก (ข้ามไป) มี unit test ใน #102
- [ ] ผู้ใช้หลาย group ได้สิทธิ์เป็น union เช่น `coordinator` + `instructor` แก้หลักสูตรได้และเห็น advisee ของตน
- [ ] token ที่ `email_verified` ไม่ใช่ `true` ได้ 403 ทุก route ที่ป้องกัน
- [ ] route ที่ป้องกันซึ่งถูกเรียกโดยไม่มี authorizer claims คืน 401 และไม่คืนข้อมูล ครอบคลุมการ invoke Lambda ตรงและ route ที่ตั้งค่าผิด
- [ ] `GET /me` คืน `{ email, roles, studentCode?, adviseeCount? }`
- [ ] ไม่มี handler ใดเทียบ string ของ group เอง ทุกการตรวจผ่าน module กลาง

### [#81](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/81) · [V4][Backend] Graduation audit engine with 3-state verdict and checklist

**ความสำคัญ:** MUST

**รายละเอียด**
`domain/graduationAudit.ts` เป็น pure function รับ tree เกณฑ์จบ ข้อมูลนักศึกษา รายการเรียน และสถานะข้อมูล แล้วคืนผลตรวจ

ผลตรวจประกอบด้วย:
- **ผล:** `ELIGIBLE`, `NOT_ELIGIBLE` หรือ `INCOMPLETE_DATA`
- **Checklist** ที่แต่ละเงื่อนไขเป็น ผ่าน, ไม่ผ่าน, รอผล หรือไม่มีข้อมูล เงื่อนไขได้แก่ หนี้ค้าง สถานภาพ ระยะเวลาศึกษา หน่วยกิตรวม GPAX กฎเกรด และทุกหมวด
- **ตัวเลขรายหมวด:** หน่วยกิตที่ต้องการ ได้แล้ว และรอผล พร้อมวิชาที่นับ
- **ความคืบหน้าวิชาโท**
- **`dataStatus`:** `{ asOfTerm, importedAt, isStale, missingTerms, pendingCourses }`
- **เหตุผลที่คนอ่านเข้าใจ**

TC1 ต้องการรายการเงื่อนไขที่ยังไม่ผ่าน TC2 ต้องการ `dataStatus` เพื่อดูว่าระบบรายงานข้อมูลที่ไม่ครบได้ชัดแค่ไหน

**Issue ที่เกี่ยวข้อง**
- ขึ้นกับ #75 และ #78
- ต้องทำก่อน #83
- test ใน #102
- การ precompute ผลเลื่อนเป็น future work (V6 ใช้ cache ใน #124 แทน)

**Definition of Done**
- [ ] engine เป็น pure และ deterministic: ไม่มี I/O ไม่อ่านเวลาเองนอกจาก "now" ที่ส่งเข้ามา
- [ ] การจัดการเกรด:
  - A ถึง D และ S นับว่าผ่าน
  - F, U และ W ไม่นับ
  - I และ IP นับเป็นหน่วยกิตรอผล
  - วิชาที่เรียนซ้ำนับหน่วยกิตครั้งเดียว และใช้เกรดที่ดีที่สุดกับกฎ "C ขึ้นไป"
- [ ] หน่วยกิตของหมวดคือวิชาที่ผ่านแบบไม่ซ้ำซึ่งจับคู่กับหมวดนั้นหรือหมวดลูก เทียบกับขั้นต่ำของหมวดเอง วิชาที่อยู่ 2 หมวดนับในทั้งสองหมวด
- [ ] ใช้เฉพาะหมวดลูกของ 2.1.3 ที่ตรงกับแผนของนักศึกษา
- [ ] วิชาเลือกเสรีคำนวณท้ายสุด จากวิชาที่ผ่านแต่ไม่ถูกนับที่อื่น ยกเว้นวิชาศึกษาทั่วไประดับ 100
- [ ] วิชาโทไม่เปลี่ยนผล แต่ยังรายงานความคืบหน้า
- [ ] ผลเป็นไปตามกฎ:
  - `ELIGIBLE` เฉพาะเมื่อทุก check ผ่านบนข้อมูลที่ครบ
  - `INCOMPLETE_DATA` เฉพาะเมื่อทุก check ที่ไม่ผ่านหรือไม่รู้ผลยังอาจเปลี่ยนได้เมื่อภาคที่ขาดหรือเกรดที่รอผลมาถึง
  - นอกนั้น `NOT_ELIGIBLE` เช่น หนี้ค้างให้ `NOT_ELIGIBLE` แม้ข้อมูลไม่ครบ
- [ ] นักศึกษาในหลักสูตรที่ไม่มีเกณฑ์ (`cnc`) ได้ `INCOMPLETE_DATA` พร้อมเหตุผล "ระบบยังไม่มีเกณฑ์การจบของหลักสูตรนี้"
- [ ] GPAX ใช้ค่าจากสำนักทะเบียนถ้ามี GPAX ที่คำนวณเองเป็นค่าสำรองที่ระบุชัด
- [ ] การตรวจระยะเวลาศึกษาเทียบ `regular_semesters_enrolled` กับ `max_regular_semesters` (16)

### [#82](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/82) · [V4][Backend] Registrar CSV import with batch history

**ความสำคัญ:** MUST

**รายละเอียด**
FR6 ต้องการวิธีแลกเปลี่ยนที่เหมาะกับข้อมูล สำนักทะเบียนไม่มี API ข้อมูลเปลี่ยนราวภาคละครั้ง และเป็นข้อมูลส่วนบุคคล จึงแลกเปลี่ยนเป็นไฟล์ batch และ ADR ใน #71 บันทึกทางเลือกไว้

**`POST /registrar/imports`** (staff เท่านั้น) รับเนื้อหา CSV และภาคของข้อมูล แล้วนำเข้าแบบ synchronous:
- งานอยู่ใน `importBatch()` ที่ไม่ผูกกับช่องทางรับไฟล์ จึงนำไปใช้กับ worker แบบ asynchronous ภายหลังได้
- ตรวจไฟล์ซ้ำด้วย SHA-256
- ตรวจทุกแถว
- สถานะ batch เป็น `applied`, `partial` หรือ `failed` และเก็บ error รายแถว
- ไฟล์ที่เสียทั้งไฟล์ไม่เปลี่ยนอะไร
- snapshot ของนักศึกษาแต่ละคนถูกแทนที่แบบ atomic

**`GET /registrar/imports`** แสดงรายการ batch

**Issue ที่เกี่ยวข้อง**
- ขึ้นกับ #73 และ #80
- ต้องทำก่อน #83 และ #98
- ใช้ #76
- การนำเข้าแบบ asynchronous (S3 + worker) เลื่อนเป็น future work

**Definition of Done**
- [ ] เฉพาะ `staff` เรียกทั้งสอง route ได้ บทบาทอื่นได้ 403 และ guest ได้ 401
- [ ] นำเข้าไฟล์ของ #76 แล้วเกิดแถวใน `students` และ `student_course_records` และ batch `applied` ที่จำนวนแถวและนักศึกษาถูกต้อง
- [ ] อัปโหลดไฟล์เดิมซ้ำคืน batch เดิมและไม่เปลี่ยนอะไร
- [ ] ไฟล์ที่ header ผิด encoding ผิด หรือไม่มีแถวข้อมูลถูกเก็บเป็น `failed` และ snapshot เดิมทุกคนไม่เปลี่ยน (เทียบจำนวนแถวก่อนและหลัง)
- [ ] ไฟล์ที่มีบางแถวผิดเป็น `partial`:
  - แถวที่ถูกปฏิเสธมีเลขบรรทัดและเหตุผล
  - นักศึกษาที่มีแถวผิดคง snapshot เดิม ไม่มีนักศึกษาที่ถูกแทนที่ครึ่งเดียว
- [ ] แต่ละ batch รันใน transaction เดียว ถ้าล่มกลางทางจะไม่มีอะไรถูกนำเข้าครึ่งเดียว
- [ ] request ใหญ่เกินคืน 413 พร้อมข้อความชัดเจน
- [ ] บันทึกขนาดไฟล์ใหญ่สุดที่อยู่ในขีดจำกัด 30 วินาทีของ API Gateway และ 6 MB ของ Lambda ไว้ให้ V6
- [ ] `importBatch()` ไม่ผูกกับชนิด event ของ API Gateway
- [ ] แต่ละ batch บันทึกอีเมลของผู้อัปโหลดและภาคของข้อมูล

### [#83](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/83) · [V4][Backend] Graduation endpoints: own, advisees, any student

**ความสำคัญ:** MUST

**รายละเอียด**
3 route ให้ผลการตรวจการจบ:
- **`GET /graduation/me`** (นักศึกษา): หาแถวในรายชื่อที่ `email` ตรงกับอีเมลใน token ที่ยืนยันแล้ว
- **`GET /graduation/students`**: อาจารย์เห็น advisee ของตน (จับคู่ด้วย `advisor_email`) เจ้าหน้าที่เห็นนักศึกษาทุกคน ค้นด้วยรหัสหรือชื่อและแบ่งหน้าได้
- **`GET /graduation/students/{studentCode}`**: อาจารย์เปิดได้เฉพาะ advisee ของตน เจ้าหน้าที่เปิดได้ทุกคน

ทุก response มีสรุปนักศึกษา ผลจาก engine และ `dataStatus`

**Issue ที่เกี่ยวข้อง**
- ขึ้นกับ #80, #81 และ #82
- ต้องทำก่อน #93 และ #94
- แทนที่ #43 และ #44

**Definition of Done**
- [ ] นักศึกษาที่อีเมลอยู่ในรายชื่อได้ผลของตนเอง
- [ ] นักศึกษาที่ไม่มีแถวในรายชื่อได้ 404 พร้อมข้อความว่ายังไม่ได้นำเข้าข้อมูลทะเบียน
- [ ] ไม่มี route ใดให้นักศึกษาอ่านผลของคนอื่น ทุกความพยายามได้ 403
- [ ] อาจารย์เห็นเฉพาะนักศึกษาที่ `advisor_email` ตรงกับอีเมลที่ยืนยันแล้วของตน ขอคนอื่นได้ 403
- [ ] เจ้าหน้าที่แสดงรายการและค้นนักศึกษาทุกคนด้วยรหัสหรือชื่อพร้อมแบ่งหน้าได้
- [ ] coordinator ที่ไม่ได้อยู่ใน `instructor` หรือ `staff` ด้วยได้ 403
- [ ] ทุก response มี `dataStatus` นักศึกษาที่มีภาคขาดได้ `INCOMPLETE_DATA` พร้อมรายการใน `missingTerms`
- [ ] ตรวจกับข้อมูล #76 ทุกบทบาท
- [ ] ปิด #43 และ #44 พร้อม comment ชี้มาที่นี่

### [#84](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/84) · [V4][Backend] Public graduation requirements endpoint

**ความสำคัญ:** MUST

**รายละเอียด**
FR1 ต้องการให้ guest เห็นเงื่อนไขการจบ `GET /curriculum/{curriculumId}/requirements` เป็น route สาธารณะ คืน:
- tree หมวดพร้อมหน่วยกิตขั้นต่ำและรายวิชาในแต่ละหมวด
- กฎระดับหลักสูตร: 123 หน่วยกิต, GPAX 2.00, 16 ภาคปกติ, ไม่มีหนี้ และสถานภาพปกติ
- เอกสารที่มา

ไม่คืนข้อมูลส่วนบุคคล

**Issue ที่เกี่ยวข้อง**
- ขึ้นกับ #75 และ #79
- ต้องทำก่อน #95

**Definition of Done**
- [ ] คืน tree เต็มของ applied-cs และ cis-cs ตรงกับ #75
- [ ] สำหรับ `cnc` คืนสถานะ "ยังไม่มีเกณฑ์" ที่ชัดเจน ไม่ใช่ error
- [ ] ใช้ได้โดยไม่มี token และไม่อยู่หลัง JWT authorizer
- [ ] หลักสูตรที่ไม่รู้จักคืน 404 ID ผิดรูปคืน 400
- [ ] ไม่มีข้อมูลนักศึกษา

### [#85](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/85) · [V4][Backend] Curriculum edit endpoints with optimistic locking

**ความสำคัญ:** MUST (การจัดการ 409 เป็น SHOULD)

**รายละเอียด**
FR7: ผู้ดูแลหลักสูตรเพิ่ม ย้าย และลบวิชาในแผนการเรียนผ่าน `POST|PUT|DELETE /curriculum/{curriculumId}/entries` ทุกการเขียนรันใน `withTx(actor, fn)` ที่ตั้ง `app.actor_email` และ `app.actor_role` trigger audit จึงบันทึกได้ว่าใครแก้ `PUT` และ `DELETE` ส่ง `version` ของแถวมาด้วย ถ้าไม่ตรง API คืน 409 พร้อมแถวปัจจุบัน ผู้ดูแล 2 คนจึงเขียนทับกันโดยไม่รู้ตัวไม่ได้

**Issue ที่เกี่ยวข้อง**
- ขึ้นกับ #73 และ #80
- ต้องทำก่อน #96
- แถว audit ส่งต่อให้ #86

**Definition of Done**
- [ ] เฉพาะ `coordinator` เรียก route เหล่านี้ได้ บทบาทอื่นได้ 403 และ guest ได้ 401
- [ ] เพิ่ม ย้าย (ปี ภาค แผน) และลบรายการได้ และทุกการเปลี่ยนแปลงเห็นผ่าน `GET /curriculum/{curriculumId}`
- [ ] ทุกการเปลี่ยนแปลงเขียน `curriculum_edit_log` 1 แถวพอดี มี `source = 'api'` พร้อมอีเมลและบทบาทของผู้ดูแล
- [ ] รหัสวิชา แผน ปี หรือภาคที่ไม่ถูกต้องคืน 400 พร้อม error ราย field แผนถูกตรวจกับแผนที่มีในฐานข้อมูล ซึ่งแก้ปัญหาไม่ตรงกันของ V3 ไปด้วย
- [ ] *(SHOULD)* การแก้ 2 ครั้งที่อิง `version` เดียวกัน ครั้งแรกสำเร็จ ครั้งที่สองได้ 409 พร้อมแถวปัจจุบัน ไม่มีการเขียนทับแบบเงียบ

### [#86](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/86) · [V4][Backend] Curriculum change history endpoint

**ความสำคัญ:** MUST

**รายละเอียด**
FR8: `GET /audit/curriculum-changes` (coordinator เท่านั้น) แสดงว่าใครเปลี่ยนอะไรเมื่อไร เรียงใหม่สุดก่อน พร้อมค่าเก่าและใหม่ source (`api` หรือ `db`) และสรุป กรองตามหลักสูตร ชนิด entity ผู้แก้ และช่วงวันที่ได้ และแบ่งหน้า

**Issue ที่เกี่ยวข้อง**
- ขึ้นกับ #73 และ #80
- ต้องทำก่อน #96

**Definition of Done**
- [ ] เฉพาะ `coordinator` อ่านประวัติได้ คนอื่นได้ 403 (โค้ดปัจจุบันอนุญาต `staff` อ่านได้ด้วย ตาม README)
- [ ] หลังแก้ผ่าน #85 แถวใหม่สุดแสดงอีเมล บทบาท เวลา ชนิดการเปลี่ยน และค่าเก่าและใหม่ของผู้แก้
- [ ] การแก้ตรงใน DBeaver แสดงด้วย `source = 'db'` และไม่มีอีเมลผู้แก้
- [ ] ตัวกรองและการแบ่งหน้าทำงาน และขนาดหน้าจำกัดที่ 100
- [ ] ไม่มี route ใด update หรือ delete แถว log

### [#87](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/87) · [V4][Backend] Q&A search and question submission

**ความสำคัญ:** MUST

**รายละเอียด**
FR2 โดยไม่ใช้ LLM มี 2 route สาธารณะ:
- **`GET /qa/search?q=`** คืน:
  - รายการ FAQ ที่จัดอันดับแล้ว จับคู่ด้วย keyword containment
  - วิชาที่เกี่ยวข้อง จับคู่ด้วยรหัสหรือชื่อ
  - ลิงก์ไปหน้าที่มีรายละเอียด
- **`POST /qa/questions`** เก็บคำถามที่ยังไม่มีใครตอบ:
  - อีเมลติดต่อ (ไม่บังคับ)
  - `asked_by_email` เมื่อผู้ใช้ login อยู่

workflow การตอบคำถามเลื่อนเป็น future work

**Issue ที่เกี่ยวข้อง**
- ขึ้นกับ #77 และ #79
- ต้องทำก่อน #97
- V7 บันทึกการค้นเป็นสถิติแบบไม่มีตัวตน (#128)

**Definition of Done**
- [ ] ค้นได้โดยไม่มี token คำค้นภาษาไทยที่ไม่มีช่องว่างจับคู่กับ keyword ของ FAQ ได้ รหัสวิชา (เช่น `CS361`) และชื่อวิชาไทยหรืออังกฤษคืนวิชาที่เกี่ยวข้อง
- [ ] จำกัดจำนวนผลและเรียงตามคะแนนการจับคู่ คำค้นว่างคืน 400
- [ ] คำถามที่ส่งมาถูกเก็บด้วยสถานะ `open`
  - ข้อความต้องยาว 3–1000 ตัวอักษร และตรวจอีเมลติดต่อถ้ามี
  - HTML ถูกเก็บเป็นข้อความธรรมดาและไม่ถูก render
- [ ] `POST /qa/questions` มี route throttle ของตัวเอง (ตั้งใน #89)
- [ ] response ยืนยันว่าบันทึกคำถามแล้ว และชี้ไป FAQ หรือวิชาที่เกี่ยวข้องถ้ามี

### [#88](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/88) · [V4][Infra] Lambda in the VPC: LabRole, environment, security groups

**ความสำคัญ:** MUST

**รายละเอียด**
deploy package จาก #78 เป็น API Lambda ตัวเดียว:
- **Role:** `LabRole` ซึ่งเป็น role เดียวที่ใช้ได้
- **Network:** ต่อกับ subnet ของ VPC ที่ RDS ใช้ พร้อม security group ของตัวเอง
- **Environment:**
  - `DATABASE_URL` (host, database, user และ password ใน URL เดียว ไม่มี `sslmode`)
  - `ALLOWED_ORIGINS`
  - `API_BASE_PATH` เฉพาะเมื่อ stage ไม่ใช่ `$default` (เช่น `/prod`)

  ความเก่าของข้อมูลไม่ต้องตั้งค่า ภาคล่าสุดที่ควรมีคำนวณจากวันที่ปัจจุบัน

password เป็น environment variable ของ Lambda ที่เข้ารหัสขณะเก็บ ไม่ใช้ Secrets Manager เพราะ Lambda ใน VPC ต้องมี NAT gateway หรือ interface endpoint ถึงจะเรียกได้ ซึ่งเสียราว $7–32 ต่อเดือน (ADR ใน #71) timeout ต่ำกว่าขีด 30 วินาทีของ API Gateway

เพราะ pool มีขนาด 1 แต่ละ execution environment ของ Lambda ถือ connection ได้ไม่เกิน 1 concurrency จึงเป็นเพดานของจำนวน connection

#46 ขอให้ review IAM แบบ least privilege แต่ `LabRole` ใน Learner Lab ลดสิทธิ์ไม่ได้ ส่วน V4 ของ issue นั้นจึงเป็นบันทึกช่องว่างพร้อม policy ที่จะใช้ในบัญชีปกติ V7 ชดเชยด้วย DB role แบบ least privilege (#131) และ Well-Architected review (#135)

**Issue ที่เกี่ยวข้อง**
- ขึ้นกับ #70 และ #78
- ต้องทำก่อน #89
- แทนที่ #46 (ส่วน V4) ส่วนสุดท้ายอยู่ที่ #131 และ #135

**Definition of Done**
- [ ] การตั้งค่า function:
  - ใช้ `LabRole`
  - runtime เป็น Node.js และบันทึกเวอร์ชัน
  - handler อยู่ใน `dist/`
  - timeout ต่ำกว่า 30 วินาที
  - บันทึกขนาด memory (เป็น baseline ของ V6)
- [ ] ต่อกับ subnet อย่างน้อย 2 subnet และ security group เฉพาะที่ security group ของ RDS รับ `GET /health` รายงาน `"database": "ok"`
- [ ] environment variable บันทึกใน #108 และ password ไม่อยู่ทั้งใน repository และ log
- [ ] บันทึกผล `aws lambda get-account-settings` และจำกัด connection:
  - reserved concurrency ทำให้ (concurrency × pool 1) ต่ำกว่า `max_connections` ของ RDS
  - ถ้า limit ของบัญชีต่ำเกินกว่าจะตั้ง reserved concurrency ให้บันทึกไว้ และใช้ limit ของบัญชีเป็นเพดาน
- [ ] log group ของ function มี retention (เช่น 14 วัน)
- [ ] ปิด #46 สำหรับ V4 พร้อมบันทึก:
  - ทำไม `LabRole` ลดสิทธิ์ใน Learner Lab ไม่ได้
  - policy แบบ least privilege ที่จะใช้ในบัญชีปกติ
  - การชดเชยใน V7 (#131, #135)

### [#89](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/89) · [V4][Infra] HTTP API routes, JWT authorizer, throttling, CORS

**ความสำคัญ:** MUST

**รายละเอียด**
ตั้งค่า API Gateway HTTP API หน้า Lambda ของ #88:
- Cognito JWT authorizer บน route ที่ป้องกัน
- throttling ระดับ stage และ route
- CORS สำหรับเว็บ HTTPS

เมื่อตั้ง CORS บน HTTP API แล้ว API Gateway ตอบ preflight เองและแทนที่ CORS header ที่ Lambda ส่งมา หลัง deploy จึงใช้ค่าของ API Gateway ส่วน allow-list ใน Lambda (#79) ใช้แค่กับ dev server บนเครื่อง ทั้งสองรายการต้องตรงกัน

**Issue ที่เกี่ยวข้อง**
- ขึ้นกับ #69 และ #88
- ต้องทำก่อนทุก issue ฝั่ง frontend ตอน deploy รวมถึง #103 และ #105
- แทนที่ #48

**Definition of Done**
- [ ] API เป็น HTTP API (ไม่ใช่ REST) ใช้ Lambda proxy integration, payload format 2.0
- [ ] การตั้งค่า JWT authorizer:
  - issuer: URL ของ Cognito user pool
  - audience: app client ID
  - identity source: `$request.header.Authorization`
- [ ] route สาธารณะ (ไม่มี authorizer):
  - `GET /health`
  - `GET /courses`, `GET /courses/{id}`, `GET /curricula`
  - `GET /curriculum/{curriculumId}`, `GET /curriculum/{curriculumId}/electives`, `GET /curriculum/{curriculumId}/requirements`
  - `GET /qa/search`, `POST /qa/questions`
- [ ] route ที่ป้องกัน (JWT authorizer):
  - `GET /me`
  - `GET /graduation/me`, `GET /graduation/students`, `GET /graduation/students/{studentCode}`
  - `POST|PUT|DELETE /curriculum/{curriculumId}/entries`
  - `GET /audit/curriculum-changes`
  - `POST|GET /registrar/imports`
- [ ] request ที่ไม่มี token ได้ 401 จาก API Gateway เช่นเดียวกับ token หมดอายุหรือปลอม token ที่ถูกต้องไปถึง Lambda
- [ ] Throttling:
  - ตั้งและบันทึก rate และ burst ค่าเริ่มต้นของ stage
  - `POST /qa/questions` และ `POST /registrar/imports` มี route limit เข้มกว่า
  - เกิน limit แล้วได้ 429 (หลักฐานใน #105)
- [ ] CORS อนุญาต:
  - origin: S3 HTTPS origin และ localhost dev origin
  - method: เฉพาะที่ใช้
  - header: `Authorization` และ `Content-Type`

  preflight จากเว็บที่ deploy แล้วสำเร็จ
- [ ] เปิด access log ของ stage เป็น JSON มี request ID, route, status, latency และ claim อีเมลของผู้เรียก
- [ ] บันทึก URL ของ API สำหรับ `frontend/config.js`
- [ ] ปิด #48 พร้อม comment ชี้มาที่นี่

### [#90](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/90) · [V4][Infra] CloudWatch alarms with SNS email

**ความสำคัญ:** SHOULD

**รายละเอียด**
ความพร้อมใช้งานต้องมีการตรวจจับ ไม่ใช่แค่การป้องกัน alarm บน metric ของ API, Lambda และ RDS ส่งอีเมลผ่าน SNS topic เดียว failure ระหว่างทดสอบกับผู้ใช้จึงถูกรู้โดยไม่ต้องมีคนเฝ้า console failure test ของ #104 ก็ใช้ alarm เหล่านี้เป็นหลักฐาน

**Issue ที่เกี่ยวข้อง**
- ขึ้นกับ #88 และ #89
- ใช้โดย #104
- กำหนดใน template ของ V5 (#116)

**Definition of Done**
- [ ] มี SNS topic และยืนยันการ subscribe อีเมลของผู้พัฒนาแล้ว
- [ ] กำหนด alarm:
  - Lambda `Errors` ≥ 1 ใน 5 นาที
  - Lambda `Throttles` ≥ 1
  - API Gateway `5xx` ≥ 5 ใน 5 นาที
  - RDS `CPUUtilization` > 80 % นาน 15 นาที
  - RDS `FreeStorageSpace` < 2 GB
  - RDS `DatabaseConnections` ใกล้เพดาน concurrency
- [ ] ทุก alarm เคยทำงานอย่างน้อย 1 ครั้ง เช่น หยุด RDS แล้ว alarm 5xx ทำงานและอีเมลมาถึง เก็บ screenshot ไว้
- [ ] บันทึกจำนวน alarm และค่าใช้จ่ายรายเดือน (ราว $0.10 ต่อ alarm)

### [#91](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/91) · [V4][Frontend] Design system and shared layout

**ความสำคัญ:** MUST

**รายละเอียด**
ออกแบบเว็บใหม่โดยคงสีเดิมไว้

`style.css`:
- **สี:**
  - token ของ palette เดิม
  - เฉดเข้มขึ้นให้ข้อความขนาดเล็กผ่าน WCAG AA
  - badge สถานะชุดเดียวและรูปแบบตารางเดียวทุกหน้า
- **ตัวอักษร:**
  - Prompt สำหรับหัวข้อและเมนู, Sarabun สำหรับเนื้อหา
  - line height ของเนื้อหาราว 1.7 สำหรับภาษาไทย
  - ไม่มี letter-spacing บนข้อความไทย
- **Layout:**
  - token ระยะห่างและมุมโค้ง
  - 3 breakpoint: 640, 900 และ 1200 px
  - แถบสี
- **ทำความสะอาด:** ลบ CSS ที่ไม่ใช้ `!important` ทุกตัว และ style แบบ inline และระดับหน้าทั้งหมด

`layout.js` สร้าง header, sidebar และ footer จากที่เดียว เมนูขึ้นกับบทบาทของผู้ใช้ แต่ละหน้าจึงมีแค่ `<div data-layout>`

**Issue ที่เกี่ยวข้อง**
- ต้องทำก่อน #92 และทุก issue ของหน้า (#93 – #101)

**Definition of Done**
- [ ] คง palette เดิม สีข้อความที่ใช้กับขนาดเล็กผ่าน WCAG AA 4.5:1 และ PR ระบุการตรวจ contrast
- [ ] Font:
  - Prompt สำหรับหัวข้อและเมนู, Sarabun สำหรับเนื้อหา
  - โหลดทั้งสองจาก Google Fonts URL เดียวที่ถูกต้อง
- [ ] ไม่มี `letter-spacing` กับข้อความไทย และ line height ของเนื้อหาราว 1.7
- [ ] เหลือแค่ breakpoint 640, 900 และ 1200 px และทุกหน้าใช้ได้ที่ 375 px โดยไม่มี horizontal scroll
- [ ] ทุกหน้าใช้ badge สถานะชุดเดียวกัน (pass, warn, fail, info) และรูปแบบตารางเดียวกัน
- [ ] grep ไม่พบ `!important`, `<style>` ระดับหน้า หรือ attribute `style=` แบบ inline
- [ ] header, sidebar และ footer มาจาก `layout.js` เท่านั้น:
  - รายการเมนูขึ้นกับบทบาท
  - ปุ่ม hamburger เป็น `<button>` มี `aria-expanded`
  - จัดการ focus เมื่อเปิดและปิดเมนู
- [ ] แนบ screenshot ทุกหน้าที่ความกว้าง desktop และ 375 px ใน PR

### [#92](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/92) · [V4][Frontend] Shared client modules: config, API client, auth, audit renderer

**ความสำคัญ:** MUST (retry และ fallback เป็น SHOULD)

**รายละเอียด**
ทุกหน้าใช้ module ชุดเดียวกัน:
- **`config.js`:** URL ของ API และ domain, client, redirect URL ของ Cognito แทน placeholder ใน `auth-config.js` และ `API_BASE` ที่ hard-code ไว้
- **`api.js`** ครอบ `fetch`:
  - timeout ทุก request
  - retry พร้อม backoff เฉพาะ GET
  - ข้อมูลรายวิชาสาธารณะเก็บ response ล่าสุดที่ดีไว้แสดงเมื่อ API ล่ม
  - ข้อความชัดเจนสำหรับ 401, 403, 404, 409, 429 และ 503
  - ไม่ส่ง header `Authorization` กับ GET สาธารณะ
- **`auth.js`:**
  - login ผ่าน Hosted UI ด้วย PKCE
  - บทบาท `staff`
  - จับคู่ group แบบตรงทุกตัว รองรับผู้ใช้หลาย group
  - ล้าง token ที่หมดอายุ
  - decode claim ของ token เป็น UTF-8 ชื่อภาษาไทยจึงแสดงถูก
- **`gradAudit.js`:** ตัวแสดงผลการตรวจการจบตัวเดียวที่ทั้งสองหน้าใช้ เขียนผ่าน `textContent` เท่านั้น ซึ่งปิด XSS ที่ `graduation-status.html:186` เดิม

**Issue ที่เกี่ยวข้อง**
- ขึ้นกับ #69 และ #91
- ต้องทำก่อน #93 – #101
- แทนที่ #42 (ฝั่ง client)

**Definition of Done**
- [ ] ไม่มีหน้าใด hard-code URL ของ API หรือค่า Cognito และลบ `auth-config.js` แล้ว
- [ ] login, callback, การเก็บ token และ redirect ตามบทบาททำงานได้ทั้ง 4 group และผู้ใช้หลาย group
- [ ] ตรวจ group แบบตรงทุกตัว: group ชื่อ `student-admin` ไม่ได้สิทธิ์ `student`
- [ ] token หมดอายุถูกล้างและผู้ใช้ถูกส่งไป login ใหม่ อักษรไทยใน claim แสดงถูก
- [ ] ทุก request timeout ตามที่ตั้ง 401, 403, 404, 409, 429, 503 และ network error แสดงข้อความไทยที่อ่านเข้าใจ
- [ ] *(SHOULD)* GET retry ได้ไม่เกิน N ครั้งด้วย exponential backoff และ jitter ส่วน POST, PUT และ DELETE ไม่ retry เอง
- [ ] *(SHOULD)* เมื่อ API ล่ม หน้ารายวิชาแสดงข้อมูลล่าสุดที่โหลดสำเร็จ พร้อมข้อความ "ข้อมูลออฟไลน์ ณ <เวลา>" ที่มองเห็นชัด
- [ ] `gradAudit.js` แสดงผลผ่าน `textContent` และ DOM API เท่านั้น: ชื่อนักศึกษาที่มี `<img src=x onerror=alert(1)>` แสดงเป็นข้อความ

### [#93](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/93) · [V4][Frontend] Student graduation page on registrar data

**ความสำคัญ:** MUST

**รายละเอียด**
TC1 `graduation-requirements.html` สำหรับนักศึกษาเท่านั้น เรียก `GET /graduation/me` แทน mock data และคงโครงสร้างเดิมของหน้า:
- **แถบสถานะ:** สถานภาพและหนี้ค้าง
- **แถบหน่วยกิต:** ขั้นต่ำ, ลงทะเบียน, ผ่าน และรอผล
- **แถบระยะเวลา:** ขีดจำกัด 16 ภาคปกติและจำนวนภาคที่เรียนมาแล้ว
- **แถบเกรดเฉลี่ย:** ขั้นต่ำและค่าปัจจุบัน
- **ผลตรวจ:** 3 สถานะพร้อม checklist ของเงื่อนไขที่ยังไม่ผ่าน
- **แถบความเป็นปัจจุบันของข้อมูล**
- **ตารางหมวด:** ต้องการ ได้แล้ว รอผล เกรดเฉลี่ย และสถานะรายหมวด กดขยายหมวดเพื่อดูวิชาที่ถูกนับ
- **ความคืบหน้าวิชาโท**
- **ที่มา:** เอกสารหลักสูตรที่กฎมาจาก

**Issue ที่เกี่ยวข้อง**
- ขึ้นกับ #83 และ #92
- ใช้โดย #104 และ #106
- แทนที่ #43 (ร่วมกับ #83)

**Definition of Done**
- [ ] ลบ mock data แล้ว หน้าโหลดจาก `GET /graduation/me` มี `requireRole('student')` และบทบาทอื่นถูก redirect
- [ ] ทุกกรณีของ #76 ผลตรวจและรายการเงื่อนไขที่ไม่ผ่านตรงกับผลที่คาดใน README ของข้อมูลตัวอย่าง
- [ ] หนี้ค้าง ระยะเวลาศึกษาสูงสุด (16 ภาคปกติ) และหน่วยกิตขั้นต่ำ (123) แสดงผ่านหรือไม่ผ่านทุกข้อ
- [ ] แถบสถานะข้อมูลแสดง:
  - ภาคของข้อมูลและวันที่นำเข้า
  - ภาคที่เก่าหรือขาด
  - วิชาที่รอผล
  - ผู้ที่ต้องติดต่อ
- [ ] ขยายหมวดแล้วเห็นวิชาที่ถูกนับ วิชาที่นับใน 2 หมวดแสดงในทั้งสองหมวด
- [ ] นักศึกษาที่ไม่มีข้อมูลทะเบียนเห็นข้อความชัดเจนแทนหน้าว่าง
- [ ] แสดงที่มาของกฎ (หลักสูตร 2566, มคอ.2) บนหน้า

### [#94](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/94) · [V4][Frontend] Instructor and staff graduation status page

**ความสำคัญ:** MUST

**รายละเอียด**
TC2 ใน `graduation-status.html`:
- อาจารย์เห็นรายชื่อ advisee ของตน
- เจ้าหน้าที่ค้นนักศึกษาได้ทุกคน
- เลือกนักศึกษาแล้วเห็นผลแบบเดียวกับ #93 แบบอ่านอย่างเดียว ผ่าน `gradAudit.js` ตัวเดียวกัน

เมื่อข้อมูลทะเบียนไม่ครบ หน้าเว็บต้องบอกตรง ๆ ว่าขาดอะไร ณ เวลาใด และต้องติดต่อใคร TC2 ถามตรงนี้ว่าระบบบอกได้ชัดแค่ไหน

**Issue ที่เกี่ยวข้อง**
- ขึ้นกับ #83 และ #92
- ใช้โดย #104 และ #106
- แทนที่ #44 (ร่วมกับ #83)

**Definition of Done**
- [ ] อาจารย์เห็นเฉพาะ advisee ของตน เจ้าหน้าที่ค้นนักศึกษาทุกคนด้วยรหัสหรือชื่อได้
- [ ] เลือกนักศึกษาแล้วเห็นผลแบบ #93 แบบอ่านอย่างเดียว
- [ ] นักศึกษาที่ภาคขาดหรือไม่มีข้อมูล หน้าบอกว่าขาดอะไร ณ ภาคและวันที่ใด และต้องติดต่อใคร ผู้ทดสอบเข้าใจได้โดยไม่ต้องให้ผู้พัฒนาช่วย
- [ ] เปิดผลของคนที่ไม่ใช่ advisee ผ่าน URL แล้วเห็นข้อความ 403 ไม่ใช่หน้าว่าง
- [ ] นักศึกษาที่เปิดหน้านี้ถูก redirect ไปหน้าของตน coordinator ที่ไม่อยู่ใน `instructor` หรือ `staff` เห็นข้อความไม่มีสิทธิ์
- [ ] ชื่อนักศึกษาทดสอบที่มี HTML แสดงเป็นข้อความธรรมดา

### [#95](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/95) · [V4][Frontend] Public graduation requirements on the program page

**ความสำคัญ:** MUST

**รายละเอียด**
FR1 ต้องการให้เห็นเงื่อนไขการจบโดยไม่ต้อง login `program.html` จึงมีส่วนเงื่อนไขการจบที่โหลดจาก `/curriculum/{curriculumId}/requirements` แสดง:
- tree หมวดพร้อมหน่วยกิตขั้นต่ำ
- กฎระดับหลักสูตร: หน่วยกิตรวม GPAX ระยะเวลาศึกษาสูงสุด และเงื่อนไขอื่น
- เอกสารที่มา

**Issue ที่เกี่ยวข้อง**
- ขึ้นกับ #84 และ #92

**Definition of Done**
- [ ] ส่วนนี้แสดง tree หมวดพร้อมหน่วยกิตขั้นต่ำ GPAX ระยะเวลาศึกษาสูงสุด เงื่อนไขอื่น และที่มา
- [ ] ใช้ได้โดยไม่ login และไม่ส่ง header `Authorization`
- [ ] สำหรับ `cnc` บอกว่าระบบยังไม่มีเกณฑ์ แทนการแสดงตารางว่าง
- [ ] รหัสวิชาใน tree ลิงก์ไปรายละเอียดวิชา

### [#96](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/96) · [V4][Frontend] Curriculum editor with change history

**ความสำคัญ:** MUST

**รายละเอียด**
FR7 และ FR8 `curriculum-edit.html` ให้ผู้ดูแลหลักสูตรแก้หลักสูตรใดก็ได้ใน 3 หลักสูตร ตัวเลือกแผนมาจากข้อมูลจริง ซึ่งแก้ตัวเลือกของ V3 ที่ไม่ตรงกับฐานข้อมูล ผู้ดูแลเพิ่ม ย้าย และลบรายการในแผนได้ จัดการ version conflict (409) และมีแผงประวัติแสดง audit log

**Issue ที่เกี่ยวข้อง**
- ขึ้นกับ #85, #86 และ #92

**Definition of Done**
- [ ] เลือกได้ทั้ง 3 หลักสูตร และตัวเลือกแผนมาจาก API
- [ ] ผู้ดูแลเพิ่ม ย้าย และลบวิชาในแผนได้ และการเปลี่ยนแปลงยังอยู่หลัง reload
- [ ] *(SHOULD)* 409 แสดง "มีผู้แก้รายการนี้ก่อนแล้ว" พร้อมค่าปัจจุบัน และเสนอให้โหลดใหม่
- [ ] แผงประวัติแสดงการเปลี่ยนแปลงจาก `/audit/curriculum-changes` (ใคร อะไร เมื่อไร เก่า → ใหม่) และรองรับตัวกรอง
- [ ] ผู้ที่ไม่ใช่ coordinator ถูก redirect พร้อมข้อความ และ API ปฏิเสธอยู่แล้ว

### [#97](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/97) · [V4][Frontend] Q&A page

**ความสำคัญ:** MUST

**รายละเอียด**
FR2 หน้า Q&A ของ V1 ถูกลบไปแล้ว `qa.html` ใหม่ค้น FAQ และวิชาที่เกี่ยวข้อง และให้ guest ส่งคำถามที่ยังไม่มีคำตอบได้

**Issue ที่เกี่ยวข้อง**
- ขึ้นกับ #87 และ #92
- หน้าแสดงสถานะการตอบคำถามเลื่อนเป็น future work

**Definition of Done**
- [ ] ใช้ได้โดยไม่ login หน้ามีช่องค้นที่มี label ผล FAQ พร้อมคำตอบและลิงก์ และวิชาที่เกี่ยวข้อง
- [ ] เมื่อไม่พบผล ผู้ใช้ส่งคำถามได้ (ใส่อีเมลติดต่อได้ถ้าต้องการ) และเห็นการยืนยัน ข้อความที่ส่งแสดงเป็นข้อความธรรมดา
- [ ] มีลิงก์ไปหน้านี้จากเมนูและหน้าแรก
- [ ] 429 แสดงข้อความ "มีคำขอมากเกินไป กรุณาลองใหม่อีกครั้ง" ที่อ่านเข้าใจ

### [#98](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/98) · [V4][Frontend] Registrar import page

**ความสำคัญ:** MUST

**รายละเอียด**
FR6 หน้าใหม่สำหรับเจ้าหน้าที่เท่านั้น `registrar-import.html` ใช้เพื่อ:
- อัปโหลด CSV จากสำนักทะเบียน
- ดูตัวอย่างก่อนอัปโหลด
- ดูผลของการอัปโหลดแต่ละครั้งรวมถึง error รายแถว
- ดูประวัติ batch พร้อมภาคที่ข้อมูลเป็นปัจจุบัน

**Issue ที่เกี่ยวข้อง**
- ขึ้นกับ #82 และ #92
- ใช้โดย #104
- การอัปโหลดตรงไป S3 เลื่อนเป็น future work

**Definition of Done**
- [ ] เฉพาะเจ้าหน้าที่เปิดหน้านี้ได้
- [ ] เลือกไฟล์และภาคของข้อมูลแล้วเห็นจำนวนแถวและแถวแรก ๆ ก่อนอัปโหลด ไฟล์ที่เกินขีดของ #82 แสดงคำเตือนขนาด
- [ ] หลังอัปโหลด หน้าแสดงสถานะ batch (`applied`, `partial` หรือ `failed`) จำนวน และแถวที่ถูกปฏิเสธพร้อมเลขบรรทัดและเหตุผล
- [ ] ประวัติ batch แสดงสถานะ ภาคของข้อมูล ผู้อัปโหลด และเวลา และแสดงภาคปัจจุบันของข้อมูลเด่นชัด
- [ ] อัปโหลดไฟล์ซ้ำแสดง "นำเข้าแล้ว" พร้อม batch เดิม

### [#99](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/99) · [V4][Frontend] Home page with role-based entry points

**ความสำคัญ:** SHOULD

**รายละเอียด**
`index.html` ใหม่ มีการ์ดไปค้นรายวิชา หลักสูตร และ Q&A พร้อมการ์ดตามบทบาท:
- สถานะการจบของฉัน
- advisee ของฉัน
- นำเข้าข้อมูลทะเบียน
- แก้หลักสูตร

S3 REST endpoint ไม่เสิร์ฟ index document URL เข้าเว็บที่เผยแพร่จึงระบุไฟล์นี้ตรง ๆ

**Issue ที่เกี่ยวข้อง**
- ขึ้นกับ #92

**Definition of Done**
- [ ] ผู้ที่ไม่ได้ login เห็นแค่การ์ดสาธารณะ ผู้ที่ login แล้วเห็นการ์ดของทุกบทบาทที่ตนมีด้วย
- [ ] ทุกลิงก์ใช้ path `.html` ที่ระบุชัด
- [ ] ใช้ได้ที่ 375 px

### [#100](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/100) · [V4][Frontend] Fix the course search page

**ความสำคัญ:** MUST

**รายละเอียด**
ความถูกต้องของ FR1 ใน `courses.html`:
- ตารางวิชาเลือกอ่านชื่อ field ผิด (ราว `courses.html:356-359`) ควรโหลดจาก `/curriculum/{curriculumId}/electives`
- ค่าจาก API ถูกใส่เป็น HTML โดยไม่ escape
- ตัวกรองบางตัวหายไป
- เปิดแถวด้วย keyboard ไม่ได้

**Issue ที่เกี่ยวข้อง**
- ขึ้นกับ #92

**Definition of Done**
- [ ] ตารางวิชาเลือกแสดงข้อมูลถูกต้องจาก `GET /curriculum/{curriculumId}/electives` ทั้ง 3 หลักสูตร
- [ ] ทุกค่าจาก API แสดงเป็นข้อความ: ชื่อวิชาที่มี `<b>` แสดงตามตัวอักษร
- [ ] ตัวกรองหลักสูตร ปี ภาค หมวด และคำค้นใช้ร่วมกันได้ถูกต้อง
- [ ] แถววิชาเปิดรายละเอียดด้วย Enter หรือ Space และมี focus style ที่มองเห็น

### [#101](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/101) · [V4][Frontend] Role-based sign-in redirect; restyle the about and login pages

**ความสำคัญ:** MUST (การปรับหน้าตาเป็น SHOULD)

**รายละเอียด**
หลัง login แต่ละบทบาทถูกส่งไปหน้าเริ่มต้นของตน V3 ไม่มีบทบาท `staff` และ redirect ไม่ครบ `login.html` และ `about-cs.html` ใช้ design และรูปแบบใหม่ และเนื้อหาหน้า about ปรับให้ตรงหลักสูตร 2566

**Issue ที่เกี่ยวข้อง**
- ขึ้นกับ #92

**Definition of Done**
- [ ] หลัง login ผู้ใช้ไปที่:
  - นักศึกษา → หน้าตรวจการจบของตน
  - อาจารย์หรือเจ้าหน้าที่ → หน้าสถานะการจบ
  - ผู้ดูแลหลักสูตร → หน้าแก้หลักสูตร
  - ผู้ใช้หลาย group → หน้าแรกที่แสดงการ์ดทั้งหมดของตน
- [ ] แก้ Google Fonts URL แล้ว และทั้งสองไฟล์จัดรูปแบบให้อ่านได้ (ไม่มีบรรทัดที่ minify)
- [ ] *(SHOULD)* `about-cs.html` ตรงกับหลักสูตร 2566: 2 สาขา โครงสร้าง 123 หน่วยกิต ไม่เกิน 16 ภาคปกติ วิชาโท 4 สาขา และเส้นทางอาชีพ

### [#102](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/102) · [V4][Testing] Unit tests: graduation engine, CSV parser, role parsing

**ความสำคัญ:** MUST

**รายละเอียด**
unit test (`node:test` รันผ่าน `tsx`) ครอบคลุม logic ที่ถ้าผิดจะทำให้นักศึกษาได้คำตอบผิด: กฎการจบ การ parse CSV ของสำนักทะเบียน และการ parse claim บทบาท

**Issue ที่เกี่ยวข้อง**
- ขึ้นกับ #80, #81 และ #82
- ใช้ #76
- รันใน CI โดย #118

**Definition of Done**
- [ ] `npm test` ผ่านบน checkout ใหม่
- [ ] test ของ engine มีกรณีละ 1 test ตาม #76 และกรณีขอบดังนี้:
  - วิชาเรียนซ้ำที่ได้เกรดดีขึ้น
  - วิชาที่อยู่ 2 หมวด
  - เกรด I และ IP ที่รอผล
  - เกรด S และ U
  - เกรด W
  - วิชาเลือกเสรีที่ไม่รวมศึกษาทั่วไประดับ 100
  - ไม่นับ 2.1.3 ของอีกแผน
  - วิชาโทไม่กระทบผล
  - หลักสูตร `cnc`
- [ ] test ของ CSV parser ครอบคลุม:
  - ไฟล์ที่ถูกต้อง
  - header ผิด
  - UTF-8 BOM และบรรทัดแบบ CRLF
  - comma ใน quote
  - ชื่อภาษาไทย
  - เกรดไม่ถูกต้อง แถวซ้ำ และไฟล์ว่าง
- [ ] test การ parse บทบาทครอบคลุมทุกรูปแบบ claim จาก #80 และ union ของหลาย group
- [ ] ชื่อ test บอกกฎที่ตรวจ และรายงาน line coverage ของ `src/domain/` เป้าหมายอย่างน้อย 80 %

### [#103](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/103) · [V4][Testing] Role access matrix and unauthorized-request tests

**ความสำคัญ:** MUST

**รายละเอียด**
เขียน access matrix ราย route × บทบาท และ test อัตโนมัติกับ dev server ส่วน API ที่ deploy แล้ว test ด้วยมือด้วย token ผิด แทนที่ #49 และ #50 (V7 ทำเป็น script `scripts/e2e-roles.sh` ใน #133)

**Issue ที่เกี่ยวข้อง**
- ขึ้นกับ #83 – #89
- แทนที่ #49 และ #50

**Definition of Done**
- [ ] commit matrix (ทุก route × guest, student, instructor, staff, coordinator) ลงในเอกสาร
- [ ] test อัตโนมัติกับ dev server ตรวจ status ที่คาดของทุกช่อง รวมถึง:
  - อาจารย์เปิด advisee เทียบกับคนที่ไม่ใช่ advisee
  - นักศึกษาเปิดผลของตนเทียบกับของคนอื่น
- [ ] บน API ที่ deploy แล้ว กรณีต่อไปนี้ได้ 401 ทั้งหมด: ไม่มี token, token หมดอายุ, token จาก user pool อื่น และ token ที่ถูกแก้ เก็บผล `curl` ไว้
- [ ] ไม่มี response 4xx ใดที่มีข้อมูลของ resource ที่ป้องกัน
- [ ] ปิด #49 และ #50 พร้อม comment ชี้มาที่นี่

### [#104](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/104) · [V4][Testing] Failure tests: bad registrar file, missing terms, database stopped

**ความสำคัญ:** MUST

**รายละเอียด**
V4 กำหนดให้ระบบทำงานต่อได้เมื่อข้อมูลหรือช่องทางภายนอกไม่พร้อม test เหล่านี้แสดงพฤติกรรมเมื่อสำนักทะเบียนส่งไฟล์เสียหรือไม่ครบ เมื่อข้อมูลเก่า และเมื่อฐานข้อมูลล่ม

**Issue ที่เกี่ยวข้อง**
- ขึ้นกับ #93, #94 และ #98
- ใช้ #76 และ #90

**Definition of Done**
- [ ] ไฟล์ผิดรูปกลายเป็น batch `failed` และ snapshot เดิมไม่เปลี่ยน: จำนวนแถวและผลตรวจของนักศึกษา 1 คนเหมือนเดิมก่อนและหลัง
- [ ] ไฟล์ที่ผิดบางส่วนกลายเป็น batch `partial`: แถวที่ถูกปฏิเสธมีรายการ และนักศึกษาที่ถูกต้องถูกอัปเดต
- [ ] นักศึกษาที่มีภาคขาดได้ `INCOMPLETE_DATA` พร้อมชื่อภาคที่ขาด ในทั้งสองหน้าตรวจการจบ
- [ ] ข้อมูลที่เก่ากว่าเกณฑ์ตั้ง `isStale = true` และแสดงแถบแจ้ง
- [ ] เมื่อหยุด RDS:
  - หน้าสาธารณะแสดงข้อความออฟไลน์หรือข้อมูลล่าสุด *(ส่วน SHOULD)*
  - หน้าที่ป้องกันแสดงข้อความ 503
  - `GET /health` รายงานว่าฐานข้อมูลล่ม
  - อีเมล alarm มาถึง (ถ้าทำ #90 แล้ว)
  - เมื่อ RDS เปิดอีกครั้ง ทุกอย่างกลับมาโดยไม่ต้อง deploy ใหม่
- [ ] บันทึกผลในรายงาน test ของ V4 เป็นตาราง: สถานการณ์, ผลที่คาด, ผลจริง, ลิงก์หลักฐาน

### [#105](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/105) · [V4][Testing] k6 baseline load test

**ความสำคัญ:** SHOULD

**รายละเอียด**
วัดพฤติกรรมของระบบที่ deploy แล้วเมื่อมีผู้ใช้พร้อมกัน (theme Scale & Availability) และแสดงว่า stage throttling คืน 429 จริง ตัวเลขที่ได้เป็นค่า "ก่อน" ของ V6

**Issue ที่เกี่ยวข้อง**
- ขึ้นกับ #89
- ส่งต่อให้ #122

**Definition of Done**
- [ ] commit k6 script ของการค้นรายวิชาสาธารณะและ `GET /graduation/me` (ด้วย test token) (V6 ย้ายไปไว้ที่ `perf/k6/`)
- [ ] เพิ่มโหลดเป็นขั้นจน throttling คืน 429 บันทึก latency p50 และ p95, error rate และอัตรา 429
- [ ] ในช่วงเวลาเดียวกัน เก็บ CloudWatch metric:
  - Lambda `Duration`, `Init Duration` และ `Throttles`
  - RDS `DatabaseConnections` และ `CPUUtilization`
- [ ] บันทึกเครดิตที่ใช้ในการรันโดยประมาณ (เป้าหมาย ≤ $1)

### [#106](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/106) · [V4][Testing] User testing of TC1 and TC2 with at least 3 real users

**ความสำคัญ:** MUST

**รายละเอียด**
รายวิชากำหนดให้ทดสอบ V4 กับผู้ใช้จริงอย่างน้อย 3 คนจาก 2 บทบาทขึ้นไป ผู้ทดสอบแต่ละคนได้รับแค่สถานการณ์และเป้าหมาย ไม่ได้รับขั้นตอนทีละขั้น บันทึกของแต่ละคน:
- ทำสำเร็จเองหรือไม่
- ติดตรงไหน
- ข้อเสนอแนะ

ถ้าเป็นไปได้ ผู้ทดสอบรวมถึง 3 คนที่แนะนำไว้ใน brief ของกลุ่ม 12 และนักศึกษา

> **สถานะ:** issue นี้ปิดบน GitHub แล้ว แต่ยังไม่มีบันทึกผลจริงใน `document/v4/user-testing-v4.md` §6 ต้องหาบันทึกจริงหรือเขียนตามจริงว่าไม่มี (ติดตามใน #138)

**Issue ที่เกี่ยวข้อง**
- ขึ้นกับ #93 และ #94
- ใช้ #69 (บัญชีผู้ทดสอบ) และ #76 (ข้อมูล)
- ติดตามต่อใน #138

**Definition of Done**
- [ ] นัด session วันที่ 28–30 ต.ค. 2569 กับผู้ใช้จริงอย่างน้อย 3 คนจาก 2 บทบาทขึ้นไป (เช่น นักศึกษา 2 คนและอาจารย์หรือเจ้าหน้าที่ 1 คน)
- [ ] TC1: นักศึกษาหาคำตอบได้ว่าจบได้หรือไม่ และบอกเงื่อนไขที่ยังไม่ผ่าน
- [ ] TC2: อาจารย์หรือเจ้าหน้าที่ตรวจ advisee ที่ข้อมูลไม่ครบ และให้คะแนนว่าระบบบอกข้อจำกัดได้ชัดแค่ไหน
- [ ] บันทึกของผู้ทดสอบแต่ละคนมี:
  - บทบาทและงาน
  - ทำสำเร็จโดยไม่ต้องช่วยหรือไม่
  - เวลาที่ใช้
  - ติดตรงไหน
  - ข้อเสนอแนะ
  - ความยินยอมให้เก็บบันทึกและ screenshot
- [ ] ทุกปัญหาที่พบกลายเป็น issue พร้อม ID ของผู้ทดสอบ และลิงก์การแก้ที่ทำก่อน 2 พ.ย.
- [ ] เขียนผลลงใน `document/v4/user-testing-v4.md`

### [#107](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/107) · [V4][Docs] Code review V4

**ความสำคัญ:** MUST

**รายละเอียด**
บันทึก code review ของ V4 เป็นหลักฐาน engineering practice ทุก finding ระบุตำแหน่ง ทำไมสำคัญ สิ่งที่เปลี่ยน และวิธีตรวจว่าแก้แล้ว

**Issue ที่เกี่ยวข้อง**
- ขึ้นกับ #78 – #101

**Definition of Done**
- [ ] `document/v4/code-review-v4.md` แสดงทุก finding พร้อม file:line ระดับความรุนแรง ทำไมสำคัญ สิ่งที่เปลี่ยน และวิธีตรวจ
- [ ] ครอบคลุม finding ของ V3 เหล่านี้:
  - mock data ในทั้งสองหน้าตรวจการจบ
  - ไม่มีการตรวจสิทธิ์
  - XSS ใน `graduation-status.html`
  - bug ชื่อ field ของวิชาเลือก
  - primary key ของ `students`
  - ไม่มี `CHECK` ของบทบาท
  - audit log ที่แก้ได้
  - Lambda zip ที่ใหญ่เกิน
- [ ] ปิดท้ายด้วย:
  - การแบ่ง branch และ commit ที่แนะนำตาม issue
  - คำเตือนว่า `main` ในเครื่องตามหลัง `origin/main`

### [#108](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/108) · [V4][Docs] Learner Lab deploy guide and local testing guide

**ความสำคัญ:** MUST

**รายละเอียด**
คู่มือทีละขั้นที่คนอื่นทำตามได้ใน Learner Lab ใหม่ และคู่มือทดสอบบนเครื่องโดยไม่ใช้เครดิต

**Issue ที่เกี่ยวข้อง**
- ขึ้นกับ #68 – #90
- ถูกแทนที่ด้วยคู่มือแบบใช้ script ใน V5 (#120) ขั้นตอน manual ของ V4 เหลือเป็นภาคผนวกของ `document/deploy/deploy-learner-lab.md`

**Definition of Done**
- [ ] `document/deploy/deploy-learner-lab.md` ครอบคลุมตามลำดับ:
  1. พื้นฐาน Learner Lab: เริ่ม lab, region, อายุ credential, ดูงบ, `LabRole`, หยุด RDS, `pg_dump` รายสัปดาห์
  2. Step 0: inventory และการใช้ซ้ำ
  3. AWS CLI หรือ CloudShell
  4. RDS และ security group
  5. Migration และ seed ผ่าน DBeaver
  6. เว็บ S3 แบบ HTTPS
  7. Lambda
  8. HTTP API พร้อม authorizer, throttling และ CORS
  9. Cognito
  10. Alarm และ SNS
  11. `config.js` และการอัปโหลดเว็บ
  12. checklist ทดสอบรายบทบาท
  13. ตารางค่าใช้จ่ายและ checklist การปิดระบบ
- [ ] ทำตามคู่มือตั้งแต่ต้นหนึ่งรอบ และบันทึกเวลาที่ใช้
- [ ] `document/deploy/local-testing.md` ครอบคลุม:
  - Postgres ใน Docker, dev server และ static file server
  - ทำไมไม่ใช้ LocalStack ใน V4
  - LocalStack อาจช่วยได้ตรงไหนใน V6
- [ ] ทั้งสองคู่มือไม่มีความลับหรือข้อมูลส่วนบุคคลจริง

### [#109](https://github.com/Autthapinyakn/Group12-CS361-Project/issues/109) · [V4][Docs] README update

**ความสำคัญ:** MUST

**รายละเอียด**
README ของ V3 ระบุ 4 route ที่ไม่มีอยู่จริง ต้องอัปเดตให้ตรงกับระบบ V4

**Issue ที่เกี่ยวข้อง**
- ขึ้นกับ #108

**Definition of Done**
- [ ] README แสดงเฉพาะ route ที่มีอยู่จริง พร้อมสิทธิ์ที่ต้องใช้ของแต่ละ route
- [ ] ครอบคลุมการติดตั้ง build test และการรันบนเครื่อง และลิงก์ไปที่:
  - คู่มือ deploy
  - เอกสาร architecture และ ER
  - ไฟล์ issue นี้
- [ ] อัปเดต AI usage declaration สำหรับ V4

### V4-44 · [V4][Frontend] Header: room for the logo, one-line centred navigation, shorter footer

**ความสำคัญ:** MUST

**รายละเอียด**
feedback จาก review หน้าที่ออกแบบใหม่:

- โลโก้ชิดขอบบนและล่างของ header สูง 64 px
- ข้อความเมนูขึ้น 2 บรรทัด อยู่ต่ำกว่ากึ่งกลางแนวตั้ง และไม่อยู่กึ่งกลาง tab
- footer มีบรรทัดที่มาของหลักสูตรซ้ำ ("ข้อมูลหลักสูตรอ้างอิง มคอ.2 หลักสูตรปรับปรุง พ.ศ. 2566") ซึ่งควรอยู่ในหน้าเนื้อหา ไม่ใช่ทุกหน้า

การแก้:

- header สูง 72 px, brand badge 42 px
- ข้อความ brand อยู่บรรทัดเดียว (`white-space: nowrap`)
- ลิงก์เมนูเป็น flex item ยืดเต็มความสูง header จัดกึ่งกลางด้วย `align-items: center` และ `line-height: 1.2` แถบของ tab ปัจจุบันอยู่ที่ขอบล่างของ header
- แถบบนแสดงเฉพาะหน้าสาธารณะ หน้าตามบทบาทอยู่ในเมนูข้าง (V4-45) และซ่อนเมื่อกว้างน้อยกว่า 1200 px ซึ่ง drawer มีทุกลิงก์
- บนมือถือปุ่ม login/logout เป็นไอคอนอย่างเดียว พร้อม label ที่ซ่อนไว้สำหรับ screen reader
- ลบบรรทัดที่มาออกจาก footer

**Issue ที่เกี่ยวข้อง**
- ต่อจาก #91
- เกี่ยวกับ V4-45 และ V4-51

**Definition of Done**
- [x] โลโก้มีที่ว่างด้านบนและล่างทุกความกว้าง
- [x] ข้อความเมนูอยู่บรรทัดเดียว กึ่งกลางทั้งแนวตั้งและแนวนอน ที่ 1200 px ขึ้นไป
- [x] ไม่มีหน้าใด scroll แนวนอนเพราะ header ที่ 375, 768, 1000, 1280 หรือ 1440 px
- [x] footer ไม่แสดงบรรทัดที่มา มคอ.2 แล้ว

### V4-45 · [V4][Frontend] Side navigation on every page

**ความสำคัญ:** MUST

**รายละเอียด**
เมนูข้างมีอยู่แล้วแต่เปิดได้เฉพาะเมื่อกว้างน้อยกว่า 900 px บน desktop หน้าตามบทบาทเข้าได้ทางแถบบนเท่านั้น ซึ่งไม่มีที่พอ

ตอนนี้ `layout.js` ครอบเมนูข้างและ `<main>` ด้วย `.app-shell`:

- **1200 px ขึ้นไป:** เมนูติดอยู่ข้างเนื้อหา sticky ใต้ header และ scroll แยกได้
- **ต่ำกว่า 1200 px:** เป็น drawer แบบ off-canvas เปิดด้วยปุ่มเมนู ปิดด้วยปุ่มปิด backdrop หรือ Escape และ focus กลับไปที่ปุ่มเมนู
- เมื่อข้าม breakpoint ขณะ drawer เปิดอยู่ สถานะ drawer ถูกรีเซ็ต
- เมนูมี 2 ส่วน: หน้าสาธารณะ และหน้าของบทบาทผู้ใช้ที่ login อยู่ หน้าปัจจุบันถูกไฮไลต์ (`aria-current="page"`)
- ทุกรายการเมนูสูงอย่างน้อย 44 px

markup ของหน้าไม่เปลี่ยน: หน้ายังมี `<header id="site-header">`, `<main id="main">` และ `<footer id="site-footer">`

**Issue ที่เกี่ยวข้อง**
- ต่อจาก #91
- เกี่ยวกับ V4-44

**Definition of Done**
- [x] เมนูข้างเห็นบน desktop โดยไม่ต้องคลิก และเป็น drawer บน tablet และมือถือ
- [x] หน้าตามบทบาทแสดงเฉพาะผู้ใช้ที่มีบทบาทนั้น
- [x] Keyboard: Tab ไปถึงทุกรายการ Escape ปิด drawer และ focus ไม่หาย
- [x] ทดสอบที่ 375 px และ 1280 px

### V4-46 · [V4][Frontend] Course detail dialog: details smaller than the course name

**ความสำคัญ:** SHOULD

**รายละเอียด**
ใน dialog รายวิชา (`courses.html`, `program.html`) รายละเอียด (หน่วยกิต ชื่ออังกฤษ ภาคในแผน หมวด) ใช้ขนาดและน้ำหนักเดียวกับชื่อวิชาภาษาไทยใน header ของ dialog ชื่อวิชาจึงไม่เด่น

ตอนนี้รายละเอียดเป็น definition list (`<dl class="detail-list">`): label สีจาง ค่า 15 px น้ำหนักปกติ ชื่อวิชา 24 px น้ำหนัก 500

**Issue ที่เกี่ยวข้อง**
- ต่อจาก #100

**Definition of Done**
- [x] ชื่อวิชาภาษาไทยเป็นข้อความใหญ่ที่สุดใน dialog
- [x] label และค่าของรายละเอียดเล็กกว่าชื่อและไม่เป็นตัวหนา
- [x] วิชาบังคับก่อนยังแสดงกลุ่ม AND/OR

### V4-47 · [V4][Frontend] Program page: curriculum label, study plan by year, requirement course list

**ความสำคัญ:** MUST

**รายละเอียด**
ปัญหา 3 ข้อใน `program.html`:

1. **คำว่า "null" เหนือ chip หลักสูตร**
   - สาเหตุ: `chipGroup()` ใน `ui.js` ส่ง `null` (ไม่มี label) ให้ `replaceChildren()` ซึ่งพิมพ์เป็นข้อความ "null"
   - การแก้: กรองลูกที่ไม่มีค่าออกก่อน และกลุ่มมี label "หลักสูตร"
2. **ตารางภาคไม่เท่ากัน** การ์ดภาคตัดบรรทัดตามความกว้าง ปีเดียวจึงอาจแยกหลายแถว
   - การแก้: 1 แถวต่อ 1 ปีการศึกษา: 2 คอลัมน์เท่ากันสำหรับภาค 1 และ 2 และ 3 คอลัมน์เมื่อปีนั้นมีภาคฤดูร้อน
   - ทุกแถวกว้างเท่ากัน การ์ด 2 คอลัมน์จึงยืดให้ตรงกับแถว 3 คอลัมน์
   - บน tablet: 2 คอลัมน์, บนมือถือ: 1 คอลัมน์
3. **bullet ซ้อนกันในเงื่อนไขการจบ** หลังกด "ดูรายวิชา" รายการวิชายังมี bullet ของ list ปกติใน flex container ที่ตัดบรรทัด และ bullet ทับตัวเลขหน่วยกิต
   - การแก้: list แบบ grid ไม่มี bullet 3 คอลัมน์: รหัส | ชื่อ | หน่วยกิต

**Issue ที่เกี่ยวข้อง**
- ต่อจาก #95

**Definition of Done**
- [x] ไม่มีข้อความ "null" บนหน้า และ chip หลักสูตรมี label "หลักสูตร"
- [x] แต่ละปีการศึกษาเป็น 1 แถว: 2 คอลัมน์ หรือ 3 เมื่อมีภาคฤดูร้อน ทุกแถวกว้างเท่ากัน
- [x] รายการวิชาในเงื่อนไขการจบแสดงรหัส ชื่อ และหน่วยกิตโดยไม่ทับกัน
- [x] ไม่มี horizontal scroll ที่ 375 px

### V4-48 · [V4][Database] Remove the cnc sample student (6809650019) from the registrar test data

**ความสำคัญ:** SHOULD

**รายละเอียด**
ข้อมูล export สังเคราะห์มี 6809650019 ซึ่งเป็นนักศึกษา cnc ที่หลักสูตรยังไม่มีเกณฑ์การจบในระบบ ใน `graduation-status.html` นักศึกษาคนนี้แสดงแค่ "ยังไม่ได้ตั้งค่าเกณฑ์" ทำให้ผู้ review สับสน และไม่เพิ่มอะไรให้สถานการณ์ TC2

การเปลี่ยนแปลง:

- ลบนักศึกษาออกจาก `db/sample-registrar/generate_samples.py` และสร้างไฟล์ CSV ใหม่ `registrar_2569-1.csv` เหลือนักศึกษา 9 คน 366 แถว
- พฤติกรรมของ engine กับหลักสูตรที่ยังไม่ตั้งค่า (`INCOMPLETE_DATA`) ยังมี unit test test สร้างนักศึกษาคนนั้นในโค้ดแทนการอ่านจากไฟล์ตัวอย่าง
- อัปเดตจำนวนและรายการงาน TC2 ในเอกสาร V4

**Issue ที่เกี่ยวข้อง**
- ต่อจาก #76
- เกี่ยวกับ #102 และ #106

**Definition of Done**
- [x] 6809650019 ไม่อยู่ในไฟล์ตัวอย่าง หน้า หรือเอกสารใด
- [x] `npm test` ผ่าน รวมถึงกรณีหลักสูตรที่ยังไม่ตั้งค่า
- [x] โหลดฐานข้อมูลในเครื่องใหม่ และรายชื่อของเจ้าหน้าที่แสดง 9 คน

### V4-49 · [V4][Frontend] Curriculum editor: added courses not visible in the plan table; history cluttered by seed rows

**ความสำคัญ:** MUST

**รายละเอียด**
ผู้ดูแลหลักสูตรเพิ่ม TU111 ในแผน "โครงงาน" ของ applied-cs ประวัติการแก้ไขแสดงการเพิ่ม แต่วิชาไม่ขึ้นในตาราง จึงแก้หรือลบไม่ได้

**สาเหตุ**

- API คืนรายการถูกต้อง
- ตารางแสดงทีละแผนและเปิดที่แผนแรก ("สหกิจศึกษา") แถวใหม่จึงถูกกรองออก
- ประวัติยังแสดง insert จาก seed ราว 200 แถวในตารางเกณฑ์จบ ทำให้ดูเหมือนมีการเพิ่มวิชาจำนวนมาก

**การแก้**

- ตัวกรองแผนเริ่มต้นเป็น "ทุกแผน" และตารางมีคอลัมน์แผน
- หลังบันทึก ตัวกรองเปลี่ยนเป็นแผนและรหัสของแถวที่บันทึก และแถวถูกไฮไลต์และ scroll มาให้เห็น
- ประวัติมีตัวกรอง "กลุ่ม" เริ่มต้นที่การเปลี่ยนแผนการเรียน:
  - แผน: `curriculum_courses`, `courses`, `course_prerequisites`, `curriculum_elective_courses`
  - เกณฑ์จบ: `grad_requirement_*`, `curricula`
  - ทั้งหมด
- Backend: `GET /audit/curriculum-changes?group=plan|requirements` ค่าอื่นคืน 400
- แถวของ `courses` ตรงกับทุกตัวกรองหลักสูตร เพราะรายวิชาใช้ร่วมกัน

**Issue ที่เกี่ยวข้อง**
- ต่อจาก #86 และ #96

**Definition of Done**
- [x] วิชาที่เพิ่มในแผนใดก็ตามเห็นและถูกไฮไลต์ทันที และแก้และลบได้
- [x] ประวัติค่าเริ่มต้นแสดงเฉพาะการเปลี่ยนแผนการเรียน แถวจาก seed ดูได้ผ่านตัวกรอง
- [x] ค่า `group` ที่ไม่ถูกต้องคืน 400
- [x] ทดสอบ flow เพิ่ม → แก้ → ลบในเบราว์เซอร์ และทุกขั้นขึ้นในประวัติ

### V4-50 · [V4][Frontend] Registrar import: column list overflows the format panel

**ความสำคัญ:** SHOULD

**รายละเอียด**
"รูปแบบไฟล์ที่รองรับ" แสดงชื่อ 17 คอลัมน์เป็น string เดียวคั่นด้วย comma ไม่มีช่องว่าง จึงตัดบรรทัดไม่ได้และล้นออกนอกแผง

การแก้:

- คอลัมน์เป็น ordered list ของ badge ที่ตัดบรรทัดได้
- ปุ่ม "คัดลอกแถวหัวคอลัมน์" คัดลอกบรรทัด header ที่ถูกต้อง
- ข้อความคำตอบในแผงที่ยุบได้ใช้ `overflow-wrap: anywhere`

**Issue ที่เกี่ยวข้อง**
- ต่อจาก #98
- เกี่ยวกับ #108 (CSV contract)

**Definition of Done**
- [x] ไม่มีส่วนใดของแผงรูปแบบไฟล์ล้นขอบที่ความกว้างที่ทดสอบ
- [x] header ที่คัดลอกตรงกับ contract ทุกตัวอักษร

### V4-51 · [V4][Frontend] Readability pass: type scale and font weights

**ความสำคัญ:** SHOULD

**รายละเอียด**
ข้อความตัวหนา (น้ำหนัก 600) มากเกินไป หัวข้อจึงไม่เด่นจาก label หัวตาราง รหัสวิชา badge และตัวเลข แนวทางที่ใช้มาจาก skill `ui-ux-pro-max`:

- ข้อความเนื้อหาสีเข้มบนพื้นสว่าง
- type scale ที่สม่ำเสมอ
- ข้อความเนื้อหาไม่เล็กกว่า 16 px

การเปลี่ยนแปลงใน `style.css`:

- **Type scale:**
  - 13 px: label และ badge
  - 15 px: ข้อความรองและตาราง
  - 17 px: เนื้อหา (Sarabun มี x-height เล็ก)
  - 19 px: หัวการ์ด
  - 24 px: หัวข้อส่วน
  - 32 px: หัวหน้า
- **น้ำหนัก 600 ใช้เฉพาะ:** หัวหน้า (h1), หัว hero และผลตรวจการจบ
- **น้ำหนัก 500 สำหรับ:** หัวข้อส่วน หัวตาราง รหัสวิชา ค่าสถิติ รายการเมนูปัจจุบัน
- **น้ำหนัก 400 สำหรับ:** label ของฟอร์ม badge รายการเมนู คำถาม FAQ ชื่อผู้ใช้ที่ login
- ไม่มี letter-spacing บนข้อความไทย (กฎเดิม)

**Issue ที่เกี่ยวข้อง**
- ต่อจาก #91
- เกี่ยวกับ V4-44 – V4-50

**Definition of Done**
- [x] ตัวหนาจำกัดเฉพาะ element ที่ระบุข้างบนในทุกหน้า
- [x] ข้อความเนื้อหาอย่างน้อย 16 px ทั้งมือถือและ desktop
- [x] contrast ของข้อความเนื้อหายังผ่าน WCAG AA (4.5:1)
- [x] review ทุกหน้าที่ 375 px และ 1280 px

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
