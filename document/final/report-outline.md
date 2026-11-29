# โครง Final Report (ไม่เกิน 15 หน้า) — กลุ่ม 12

รูปแบบ:
- A4 แนวตั้ง (หน้า diagram แนวนอนได้)
- Sarabun 14–16 pt มีเลขหน้า
- ไม่ใส่ source code หรือ raw log ยาว ๆ

อ้างหลักฐานด้วยรหัสจาก `evidence-index.md` เช่น `[E10]`

**ข้อความที่มี "⟨รอผลจริง⟩" ต้องเติมจากไฟล์ผลที่ commit แล้วเท่านั้น**

## ปก (ไม่นับหน้า)

- ชื่อระบบ: ระบบข้อมูลหลักสูตรและตรวจสอบการสำเร็จการศึกษา
- กลุ่ม 12 · สมาชิก: ⟨ชื่อ–รหัส⟩
- ลิงก์:
  - repo `github.com/Autthapinyakn/Group12-CS361-Project`
  - ระบบ ⟨SiteUrl จาก E01⟩
  - Evidence Index ⟨ลิงก์ไฟล์บน GitHub⟩

## 1. System Overview & Requirements (1 หน้า)

- **ปัญหา:** ข้อมูลหลักสูตรกระจายหลายแหล่ง และนักศึกษาตรวจเงื่อนไขการจบเองยาก (123 หน่วยกิต, 20+ หมวด, เกณฑ์เกรด, อายุความ 16 ภาค, หนี้ค้าง)
- **ผู้ใช้ 5 บทบาท:** ใช้ตารางจาก `context.md` §2
- **FR1–FR9 พร้อมสถานะ:** ตารางจาก `architecture-v7.md` §1 (ทำได้ / บางส่วน)
- **ข้อจำกัดที่เหลือ:**
  - ไม่มีข้อมูลทะเบียนจริง
  - Learner Lab ไม่มี CloudFront หรือ Multi-AZ และมีแค่ LabRole
  - cnc ยังไม่มีเกณฑ์จบ

## 2. V7 Architecture & Integration (2 หน้า)

- **Diagram V7:** draw.io หรือ Mermaid จาก `architecture-v7.md` §2 แบบเต็มหน้าแนวนอน `[E02]`
- **ตาราง components:** ย่อ
- **ตาราง trust boundaries:** `architecture-v7.md` §2
- **Critical user journey TC1:** sequence จาก §3 พร้อม screenshot หน้าผลตรวจ `[E22]`
- **TC2:** INCOMPLETE_DATA พร้อมเหตุผล `[E22]`

## 3. Architecture Evolution & Decisions (3 หน้า)

- **จุดเปลี่ยน 3 ครั้ง** (`architecture-v7.md` §4) ใช้ diagram V3 เทียบ V7 `[E03]`:
  1. **V4:** HTTPS + JWT + batch import + 3-state verdict
  2. **V5:** IaC + private RDS
  3. **V7:** least privilege + FR9
- **กรณีคง architecture เดิม:** V6 คง Lambda เดียวและไม่ทำ precompute เพราะผลวัด `[E15–E17]`
- **ADR หลัก 5 เรื่อง** (ปัญหา, ทางเลือก, เหตุผล, trade-off, หลักฐาน):
  1. V4-2 batch CSV + V4-3 snapshot 3 สถานะ `[E21, E25]`
  2. V4-4 JWT authorizer + ตรวจ role/scope ใน Lambda `[E21]`
  3. V5-1/V5-3 SAM + RDS private + migration Lambda `[E06, E10, E12]`
  4. V6-3 cache ใน Lambda แทน precompute `[E17]`
  5. V7-3 DB role `app_api` แทน IAM least privilege `[E26]`

## 4. V5 – Automation (3 หน้า)

- **ขอบเขต IaC/automation และส่วนที่ยังทำมือ:** `architecture-v5.md` §1 และ §6
- **เหตุผลการเลือก SAM และ trade-off:** ADR-V5-1..5
- **Workflow:** diagram §2 + ลำดับ `deploy.sh` §4
- **ผลทดลอง:**
  - deploy ครั้งแรก ⟨รอผลจริง: เวลา⟩ `[E09]`
  - teardown → rebuild ⟨รอผลจริง: เวลา teardown, deploy, รวม⟩ `[E10, E11]`
  - e2e หลัง rebuild ผ่าน ⟨n/n⟩ `[E21]`
  - CI เขียว `[E08]`
- **เกณฑ์ความสำเร็จ:**
  - smoke test ผ่านทุกข้อ
  - e2e matrix ผ่านทุกช่อง
  - migration `historyOk`
  - ไม่มีขั้นที่ต้องคลิกใน console
- **Secrets/configuration และข้อจำกัด:** ADR-V5-4, V5-6 และ §8

## 5. V6 – Performance & Cost (3 หน้า)

- **Critical path และเหตุผล:** `architecture-v6.md` §1
- **Workload/environment/metrics/วิธีทำซ้ำ:** §2 + `perf/README.md` `[E13, E14]`
- **Baseline + bottleneck:** ⟨รอผลจริง: p50/p95, dbMs/ms, queries⟩ `[E15]`
- **การเปลี่ยนแปลง:** esbuild `[E16, E19]`, cache `[E17]`, memory `[E18]`
- **กราฟหรือตาราง before–after:** median 3 รอบ ⟨รอผลจริง⟩ `[E20]`
- **Cost:**
  - ต้นทุนคงที่ ≈ $15/เดือน (RDS เป็นหลัก) และตัด public IPv4 ได้ $3.65/เดือน
  - ต้นทุนต่อ 1,000 request ⟨รอผลจริง⟩ `[E20]`
- **ข้อจำกัดของการทดลองและสิ่งที่ได้เรียนรู้:** §8

## 6. Integrated Quality & Well-Architected (1 หน้า)

- **E2E/access matrix:** ⟨n/n ผ่าน⟩ `[E21]`
- **Security:**
  - JWT 401
  - role 403
  - advisee scope
  - `verify-app-role` ⟨8/8⟩ `[E26]`
  - CSP
- **Reliability:**
  - RDS หยุด → 503 + alarm ⟨เวลา⟩ → กลับมา ⟨เวลา⟩ `[E23]`
  - throttle 429 `[E24]`
  - ไฟล์ทะเบียนเสีย `[E25]`
  - restore drill RPO/RTO ⟨รอผลจริง⟩ `[E27]`
- **ตาราง WA 6 pillars:** ย่อจาก `architecture-v7.md` §6 `[E29]`

## 7. Engineering, Feedback & Next Steps (2 หน้า)

- **Issue/PR:**
  - V4 issues #67–#109, PR #110–#112
  - V5–V7 issues #113–#138, PR #139–#142
  - CI `[E30, E31, E08]`
- **การมีส่วนร่วม:** ทำคนเดียว ระบุให้ชัด
- **Feedback ผู้ใช้จริง V4:** ⟨ต้องหาบันทึกจริง ถ้าไม่มีให้เขียนตามจริง⟩ `[E32]`
- **สิ่งที่แก้จาก review:** V4-44..51 เช่น header, sidebar, editor แสดงวิชาที่เพิ่ม `[E33]`
- **Future work:** `architecture-v7.md` §7–8
- **AI Usage Declaration (สั้น):**
  - เครื่องมือ: Claude Code
  - ส่วนที่ช่วย: ออกแบบ, เขียนโค้ด IaC/script/test, ร่างเอกสาร
  - วิธีตรวจ:
    - unit test 34+ ข้อ
    - CI
    - cfn-lint
    - รันจริงบน AWS ด้วยตนเอง
    - ตัวเลขทุกตัวมาจาก log ที่รันเอง ไม่ใช้ AI สร้างผลลัพธ์

## References (ไม่นับหน้า)

- มคอ.2 หลักสูตร วท.บ. วิทยาการคอมพิวเตอร์ 2566
- เอกสาร AWS (Lambda, API Gateway, RDS, SAM, Well-Architected)
- ข้อกำหนดรายวิชา CS361

---

## ภาคผนวก — Lightning Pitch 90 วินาที (4 ธ.ค.)

1. **(15 วิ) ปัญหา:** นักศึกษา CS ต้องตรวจเกณฑ์จบ 123 หน่วยกิต 20+ หมวดเองจากเอกสารหลายแหล่ง และอาจารย์ต้องตรวจทีละคน
2. **(25 วิ) จุดเด่นด้าน architecture:**
   - ตรวจจาก snapshot ข้อมูลทะเบียน ผลมี 3 สถานะ ถ้าข้อมูลขาดระบบบอกตรง ๆ ว่าขาดอะไร
   - ทั้งระบบสร้างใหม่ได้ด้วยคำสั่งเดียว (SAM) และฐานข้อมูลเป็น private
3. **(25 วิ) Strongest Pillar:** ⟨Reliability หรือ Security ตามผลจริง⟩ + trade-off ที่เลือก (ไม่มี Multi-AZ จึงใช้ snapshot + restore drill)
4. **(25 วิ) หลักฐานที่อยากให้ตรวจ:**
   - หยุด RDS แล้วดูว่าหน้าเว็บยังใช้ได้และ alarm ทำงาน
   - log rebuild ⟨เวลา⟩
   - ผล before–after ของ cache ⟨ตัวเลข⟩
   - QR ไป Evidence Index

## Evidence Station checklist (4 ธ.ค.)

- [ ] ระบบเปิดอยู่ (RDS started) และบัญชีทดสอบ 5 บทบาทที่ไม่มีข้อมูลส่วนบุคคล
- [ ] Architecture Snapshot พิมพ์หรือแสดงบนจอ (V7 diagram + trust boundaries)
- [ ] QR → `document/final/evidence-index.md` บน GitHub
- [ ] หลักฐาน V5 (rebuild log) และ V6 (before–after) เปิดดูได้
- [ ] เตรียมคำตอบ Accepted / Already Addressed / Needs Investigation สำหรับ blind spot ที่น่าจะถูกถาม (single-AZ, LabRole, password ใน Lambda config, ไม่มี WAF)
