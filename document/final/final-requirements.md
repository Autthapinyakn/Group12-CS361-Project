# สรุปข้อกำหนด Final (V7 Report 3 ธ.ค. + Final Presentation 4 ธ.ค.)

ต้นฉบับ:
- `document/context/CS361_V7_Final_Submission_Dec3.docx.pdf`
- `document/context/CS361_Final_Presentation_Activity_Dec4.docx.pdf`

หน้านี้สรุปสิ่งที่ต้องส่ง เกณฑ์คะแนน และหลักฐานที่กลุ่ม 12 ต้องมีในรูปเล่ม

---

## ส่วนที่ 1 — Final V7 Submission (คะแนนเก็บ 25%)

| หัวข้อ | รายละเอียด |
|---|---|
| กำหนดส่ง | **3 ธันวาคม 2569 ภายใน 23:59 น.** ผ่านช่องทาง V7 ที่อาจารย์ประกาศ |
| ไฟล์รายงาน | PDF 1 ไฟล์ต่อกลุ่ม เนื้อหาหลักไม่เกิน 15 หน้า A4 (ไม่นับปกและ References) ไม่มีจำนวนหน้าขั้นต่ำ |
| ขอบเขต | สรุป V1–V7 **รวม V5 และ V6 ที่ยังไม่ได้ส่ง** |
| เป้าหมาย | แสดงว่าระบบทำงานได้จริง ออกแบบอย่างมีเหตุผล ทดสอบสมมติฐาน และใช้หลักฐานปรับปรุงการตัดสินใจ (ไม่ใช่แค่ demo หรือใช้ service เยอะ) |

### 1.1 สิ่งที่ต้องส่ง 4 รายการ

| # | รายการ | ต้องมี | สถานะของกลุ่ม 12 |
|---|---|---|---|
| 1 | Final Report (PDF) | โครงสร้าง 7 ส่วนตามข้อ 1.2 พร้อมภาพและผลทดสอบสำคัญในตัว PDF | ร่างใน `document/final/report-outline.md` |
| 2 | Git Repository | Source code, README, IaC/automation code, tests, issues, pull requests, ADR และหลักฐานที่อ้างถึง | `github.com/Autthapinyakn/Group12-CS361-Project` |
| 3 | Working System / Test Access | ลิงก์ระบบ วิธีเข้าถึง บัญชีทดสอบ หรือขั้นตอนรันเอง ถ้ามีข้อจำกัดต้องอธิบาย | URL จาก `deploy.sh` + บัญชีทดสอบ 5 role (ต้องทดสอบว่าระบบยังตอบได้หลังจบ lab session และระบุข้อจำกัดนี้ในรายงาน) |
| 4 | Evidence Index | ลิงก์ตรงไป diagram, deployment runs, logs, test scripts/results, performance measurements, issues, feedback | `document/final/evidence-index.md` |

หน้าปกต้องมีหมายเลขกลุ่ม ชื่อระบบ และสมาชิก และ**ใส่ลิงก์รายการ 2–4 ในแบบฟอร์มส่งงาน**ด้วย

### 1.2 โครงสร้างรายงานและจำนวนหน้าที่แนะนำ

| ส่วน | หน้า | สาระสำคัญ | หลักฐานที่ต้องโชว์ใน PDF |
|---|---|---|---|
| 1. System Overview & Requirements | 1 | ปัญหา ผู้ใช้และบทบาท ขอบเขต requirement/constraint ส่วนไหนทำได้ ทำได้บางส่วน หรือยังไม่สำเร็จ และข้อจำกัดที่เหลือ | ตาราง FR1–FR9 พร้อมสถานะ |
| 2. V7 Architecture & Integration | 2 | Architecture diagram ล่าสุด, components, data flow, trust boundaries, ลำดับ end-to-end ผ่านสถานการณ์หลัก | Diagram V7 ที่อ่านชัด + sequence ของ critical user journey |
| 3. Architecture Evolution & Decisions | 3 | จุดเปลี่ยนสำคัญ 2–3 ครั้งใน V1–V7 และการตัดสินใจหลัก 3–5 เรื่อง (ปัญหา ทางเลือก เหตุผล trade-off หลักฐาน) | ADR summary |
| 4. V5 – Automation | 3 | ขอบเขต IaC/automation เหตุผลที่เลือก ขั้นตอนสร้าง/deploy ซ้ำ และผลทดสอบว่าทำได้จริง | Workflow IaC และผล rebuild |
| 5. V6 – Performance & Cost | 3 | critical path, baseline, bottleneck, สิ่งที่ปรับ, before–after, cost และสิ่งที่ได้เรียนรู้ | กราฟหรือตาราง before–after + cost |
| 6. Integrated Quality & Well-Architected | 1 | ผล E2E, access control, การรับมือ failure พร้อมหลักฐาน โยงกับ WA pillars | ตารางผลทดสอบ |
| 7. Engineering, Feedback & Next Steps | 2 | Issues/Git workflow, การมีส่วนร่วม, feedback ผู้ใช้จริงจาก V4 ที่นำไปปรับปรุง, ข้อจำกัด, future work, AI Usage Declaration | สถิติ issue/PR + ตาราง feedback |

ไม่ต้องเล่าทุกเวอร์ชันหรือแปะ diagram ครบ 7 รุ่น ให้เลือกเฉพาะการเปลี่ยนแปลงสำคัญ รวมถึงกรณีที่ทดสอบแล้ว "คง architecture เดิม" เพราะมีหลักฐานว่ายังเหมาะสม

### 1.3 V5 — Infrastructure & Deployment Automation (15 คะแนน)

คำถามที่ต้องตอบ: **ถ้าต้องสร้างหรือ deploy ใหม่ ทีมทำซ้ำได้ถูกต้องและลดการตั้งค่าด้วยมือได้แค่ไหน?**

- ส่วนไหนเป็น IaC หรือ automation และส่วนไหนยังทำมือ
- เครื่องมือที่เลือก ทางเลือกอื่น เหตุผล และ trade-off
- ลิงก์ script, configuration, workflow และขั้นตอนทำซ้ำใน README
- ผลการ create/deploy ซ้ำ**อย่างน้อย 1 ครั้ง** มีผลรันหรือ log ที่ตรวจได้ และบอกว่าสำเร็จตามเกณฑ์อะไร
- ข้อจำกัด การจัดการ secrets/configuration และสิ่งที่ควรปรับต่อ

### 1.4 V6 — Performance & Cost (15 คะแนน)

คำถามที่ต้องตอบ: **ระบบติดตรงไหน การเปลี่ยนแปลงช่วยจริงไหม และกระทบต้นทุนอย่างไร?**

- critical path อย่างน้อย 1 ส่วน พร้อมเหตุผลจากการใช้งานจริง
- test workload, environment, metrics และวิธีทดสอบที่ทำซ้ำได้
- baseline และหลักฐานที่ใช้ระบุ bottleneck หรือข้อจำกัด
- การเปลี่ยนแปลงด้าน architecture, configuration หรือ implementation ที่ทำจริง
- before–after ภายใต้เงื่อนไขที่เทียบกันได้ และตีความอย่างตรงไปตรงมา
- cost, trade-off, ข้อจำกัดของการทดลอง และสิ่งที่ยังไม่ได้ยืนยัน

### 1.5 วิธีแสดงหลักฐาน

| ต้องเห็นใน PDF | ลิงก์ไปตรวจรายละเอียด |
|---|---|
| Architecture diagram V7 ที่อ่านชัด + จุดเปลี่ยนสำคัญ + ADR summary | Diagram ขนาดเต็มที่แก้ได้, ADR ฉบับเต็ม |
| Workflow IaC/automation ตั้งแต่สร้าง infrastructure ถึง deploy + ผลยืนยันว่า deploy ซ้ำได้ | IaC, scripts, pipeline runs, logs |
| Performance before–after + cost + ความคุ้มค่า | Test scripts, raw results, dashboards |
| ผล E2E, access control, failure + feedback ผู้ใช้จริง และสิ่งที่นำไปปรับ | Test cases, screenshots/videos, issues, feedback records |

หลักการ:
- อ่าน PDF อย่างเดียวต้องเข้าใจ architecture สิ่งที่ทดลอง ผล และเหตุผลได้
- ลิงก์มีไว้ให้ตามตรวจ ไม่ใช่ใช้แทนการสรุป
- ใช้ Evidence ID เช่น `[E05] Deployment Run`, `[E08] Load Test Results`

### 1.6 เกณฑ์คะแนน Final (100)

| หัวข้อ | คะแนน |
|---|---|
| Integrated Working System (V7) & End-to-End Validation | 20 |
| Architecture Evolution & Key Decisions (V1–V7) | 20 |
| V5 – Infrastructure & Deployment Automation | 15 |
| V6 – Performance & Cost Optimization | 15 |
| Security, Reliability & Well-Architected Review | 10 |
| Engineering Process & Team Contribution | 10 |
| Evidence, User Feedback & Future Work | 10 |

### 1.7 การใช้ AI

- ใช้ AI ช่วยพัฒนา วิเคราะห์ เขียน/รีวิวโค้ด สร้าง test และทำรายงานได้ แต่ต้องเข้าใจ ตรวจ และรับผิดชอบทั้งหมด
- ต้องมี **AI Usage Declaration** สั้น ๆ: ใช้เครื่องมือไหน ช่วยส่วนไหน ตรวจหรือแก้ผลอย่างไร (ไม่ต้องแนบ prompt)
- **ห้ามสร้างหรือปลอมหลักฐาน** (test results, metrics, deployment logs, user feedback) ที่ไม่ได้เกิดจริง ถือเป็นการทุจริตทางวิชาการ ได้ **F**
- ตอนนำเสนอต้องอธิบายงานของตน เหตุผลการออกแบบ และวิธีตรวจผลที่ AI ช่วยสร้างได้

### 1.8 รูปแบบเอกสารและ checklist

รูปแบบ:
- A4 แนวตั้ง (หน้า diagram แนวนอนได้)
- ฟอนต์ Sarabun หรือ Noto Thai ขนาด 14–16 pt มีเลขหน้า
- ไม่ย่อตัวอักษรหรือภาพเพื่อให้พอหน้า
- ไม่ใส่ source code หรือ raw log ยาว ๆ

Checklist:
- [ ] PDF ≤ 15 หน้า มีปก ชื่อระบบ กลุ่ม สมาชิก และลิงก์สำคัญ
- [ ] Architecture V7 และ critical user journey ตรงกับระบบที่ใช้งานได้จริง
- [ ] Architecture evolution และ ADR summary มีเหตุผลและหลักฐาน
- [ ] V5 มีหลักฐาน create/deploy ซ้ำ และ V6 มี workload, baseline, before–after และ cost
- [ ] มีผล E2E, security/access control และ failure/reliability
- [ ] มีหลักฐาน engineering workflow, การมีส่วนร่วม และ feedback ผู้ใช้จริง
- [ ] ลิงก์เปิดได้ทั้งหมด และไม่เปิดเผย credentials, API keys, secrets หรือข้อมูลส่วนบุคคล

---

## ส่วนที่ 2 — Final Presentation (คะแนนสอบ 20%)

**Well-Architected Evidence Hunt** · 4 ธ.ค. 2569 · 09:00–12:00 น. · 16 กลุ่ม
"Show your strength · Spot what others missed · Prove it with evidence"

- แต่ละกลุ่มแสดงจุดเด่นด้าน architecture ที่โยงกับ AWS Well-Architected pillar พร้อมหลักฐานจริง
- แล้วเป็น reviewer ของกลุ่มอื่น หา **Hidden Strength** และ **Blind Spot**
- ไม่ใช่การโหวตความนิยม
- Final Report (3 ธ.ค.) เป็นหลักฐานฉบับสมบูรณ์ วันที่ 4 ไม่ต้องนำเสนอรายงานซ้ำทั้งหมด

### 2.1 สิ่งที่กลุ่มต้องเตรียม

| # | สิ่งที่ต้องเตรียม | กลุ่ม 12 จะใช้ |
|---|---|---|
| 1 | **Architecture Snapshot:** diagram V7 ที่อ่านง่าย มี components, data flow, trust boundaries + ลิงก์ repo และ ADR | Diagram V7 (`document/v7/`) พิมพ์หรือแสดงบนจอ + QR ไป repo/ADR |
| 2 | **Strongest Pillar:** เลือก 1 pillar (ระบุด้านรองได้) อธิบายการออกแบบ เหตุผล ทางเลือก trade-off และผลทดสอบ | เลือกหลังได้ผลจริง ตัวเลือกที่น่าจะชัดคือ **Reliability** (snapshot + 3-state verdict + import ไม่ทับข้อมูลดี + rebuild/restore drill) หรือ **Security** (JWT + role/scope check + private RDS + least-privilege DB role + audit log) |
| 3 | **Evidence Station:** ระบบหรือ demo ให้เพื่อนทดลอง + ลิงก์/QR ไป test results, logs, decisions **ต้องมีหลักฐาน V5 และ V6** | ระบบ live + บัญชีทดสอบที่ไม่มีข้อมูลส่วนบุคคล + QR ไป `evidence-index.md` |
| 4 | **Lightning Pitch 90 วินาที:** แก้ปัญหาอะไร จุดเด่นด้าน architecture pillar ที่เลือก และหลักฐานที่อยากให้ไปตรวจ | สคริปต์ใน `report-outline.md` ภาคผนวก |

ระหว่างกิจกรรม สมาชิกสลับเป็น **Host** (อธิบายและสาธิต) กับ **Reviewer** (ไปตรวจกลุ่มอื่น) ใช้ข้อมูลทดสอบที่ไม่มีข้อมูลส่วนบุคคลหรือความลับ

### 2.2 กำหนดการ (180 นาที)

| เวลา | กิจกรรม |
|---|---|
| 09:00–09:10 | Kickoff & Rules |
| 09:10–09:34 | Lightning Pitch (16 กลุ่ม × 90 วินาที) |
| 09:34–10:34 | Guided Evidence Hunt (3 รอบ × 20 นาที: host 5, reviewer ซักถามและทดลอง 10, เขียน Spot Card 5) |
| 10:34–11:04 | Free Floor เดินชมอิสระ ทุกคนส่ง Individual Spot Card 1 ใบ |
| 11:04–11:14 | พัก |
| 11:14–11:39 | Validate Findings: เจ้าของระบบตอบ Accepted / Already Addressed / Needs Investigation พร้อมหลักฐาน |
| 11:39–11:55 | Class Architecture Map |
| 11:55–12:00 | Closing |

### 2.3 Architecture Spot Card

ช่องที่ต้องกรอก:
1. Finding Type: Hidden Strength หรือ Blind Spot
2. Well-Architected Pillar
3. Observation
4. Evidence / Suggested Test
5. Why It Matters
6. Learning Reflection

การส่ง:
- **Guided:** กลุ่มส่ง 3 ใบ (รอบละ 1 ใบ) ต้องมี finding คุณภาพจากอย่างน้อย 2 ระบบต่างกัน
- **Free Floor:** ส่งคนละ 1 ใบ ห้ามตรวจกลุ่มตัวเอง
- ความเห็นทั่วไป เช่น "ควรเพิ่ม Security" ไม่ได้คะแนน

### 2.4 คะแนนกิจกรรม (10)

| องค์ประกอบ | คะแนน | แนวทาง |
|---|---|---|
| Group Evidence Showcase | 4 (กลุ่ม) | decision และเหตุผล 1 + trade-off 1 + test evidence 2 |
| Guided Spot Findings | 3 (กลุ่ม) | 2 findings จากคนละระบบ เฉพาะเจาะจงและมีหลักฐาน |
| Review Response & Synthesis | 1 (กลุ่ม) | ชี้แจงหรือโต้แย้งพร้อมเหตุผล + ร่วมทำ Class Architecture Map |
| Individual Free Floor Card | 2 (รายบุคคล) | 0 ไม่ส่งหรือทั่วไป, 1 มีเหตุผล, 2 มีหลักฐานหรือ test เฉพาะเจาะจง |

**การขาดสอบ:** ขาดโดยไม่มีเหตุอันสมควรได้ 0 ในส่วน Final Presentation และกิจกรรมรายบุคคล แม้ส่งรายงานแล้ว ถ้าป่วยหรือมีเหตุสุดวิสัยต้องแจ้งอาจารย์โดยเร็วพร้อมหลักฐาน

---

## ส่วนที่ 3 — หลักฐานที่กลุ่ม 12 ต้องมีในรูปเล่ม

รายการเต็มพร้อมสถานะอยู่ใน `document/final/evidence-index.md` สรุปตามหมวดคะแนน:

| หมวดคะแนน | หลักฐานที่ต้องมี (จากการรันจริงเท่านั้น) |
|---|---|
| Integrated system & E2E (20) | URL ระบบ, ผล `e2e-roles.sh` (access matrix 5 role), screenshot TC1/TC2, smoke test หลัง deploy |
| Architecture evolution (20) | Diagram V2/V3/V4/V7, ADR summary (S3 HTTPS แทน CloudFront, batch CSV, 3-state verdict, JWT + role check ใน Lambda, private RDS + IaC, cache แทน precompute) |
| V5 (15) | `infra/*.yaml`, `scripts/deploy.sh`, CI run บน GitHub Actions, log deploy ครั้งแรก, log teardown → rebuild พร้อมเวลา, `describe-stack-events` |
| V6 (15) | k6 scripts, k6 summary JSON ของ baseline และหลังปรับแต่ละขั้น, Logs Insights (duration, init duration, dbMs), ตาราง before–after, cost model |
| Security/Reliability/WA (10) | ผล 401/403, private RDS, `app_api` ทำ DDL ไม่ได้, failure tests (RDS หยุด → 503 + alarm email, 429, ไฟล์เสีย), restore drill (RTO/RPO), ตาราง WA 6 pillars |
| Engineering (10) | issue V4–V7 บน GitHub, PR, CI checks, commit history |
| Evidence/feedback/future work (10) | Evidence Index, **feedback ผู้ใช้จริงจาก V4** (ต้องหาบันทึกจริง: ผู้ทดสอบ วันที่ ผล และสิ่งที่แก้), future work |

**ความเสี่ยงที่ต้องจัดการ**
- ผล user testing V4 ใน `document/v4/user-testing-v4.md` ยังว่าง ต้องหาบันทึกจริงมาใส่ หรือทดสอบเพิ่มกับผู้ใช้จริง ถ้าไม่มีจริงให้เขียนตามจริง ห้ามแต่งขึ้น
- ระบบต้องใช้งานได้ช่วงที่อาจารย์ตรวจ: ต้องทดสอบว่า Lambda, API Gateway, S3 และ RDS ยังตอบได้หลังจบ lab session หรือไม่ (ทดสอบใน spike ของ V5) แล้วระบุผลและวิธีรันบนเครื่อง (local) เป็นทางสำรองไว้ในรายงาน
