# Architecture V6 — Performance & Cost

กลุ่ม 12 · CS361 · ระบบข้อมูลหลักสูตรและตรวจสอบการสำเร็จการศึกษา

| | |
|---|---|
| คำถามของ V6 | ระบบติดขัดตรงไหน การเปลี่ยนแปลงช่วยจริงหรือไม่ และกระทบต้นทุนอย่างไร |
| สถานะ | เครื่องมือวัดและการปรับปรุงเสร็จ (PR #141) **ผลการวัดต้องได้จากการรันจริงบน AWS** ตาม `perf/README.md` |
| Issues | #121–#127 (milestone V6) |
| หลักฐาน | E13–E20, E24 |

> **กติกา:** ทุกตัวเลขในส่วนผลการวัด (ข้อ 6) ต้องคัดลอกจากไฟล์ใน `evidence/v6/` ที่ commit แล้วเท่านั้น ถ้าการเปลี่ยนแปลงไม่ช่วย ให้รายงานตามจริง

## 1. Critical paths และเหตุผล

| Path | Request | เหตุผลจากการใช้งานจริง |
|---|---|---|
| **A. ตรวจสอบการสำเร็จการศึกษา** | `GET /graduation/students/{code}` (staff) 80% + `GET /graduation/me` (student) 20% | งานหลักของระบบ (FR4/FR5, TC1/TC2) ช่วงใกล้จบภาคมีคนใช้พร้อมกัน ข้อมูลเป็นของแต่ละคน จึง cache ที่ browser หรือ CDN ไม่ได้ ทุก request ต้องคำนวณใน Lambda และอ่าน DB (5 query ต่อครั้งใน V5) |
| **B. อ่านหลักสูตรสาธารณะ** | `GET /curriculum/{id}`, `/curriculum/{id}/requirements` | หน้าที่ผู้ใช้ทั่วไปเปิดมากที่สุด (FR1) ไม่ต้อง login ข้อมูลเปลี่ยนน้อยมาก |
| **C. นำเข้าข้อมูลทะเบียน** | `POST /registrar/imports` (250 คน ~9,000 แถว ~1.7 MB) | request ที่หนักที่สุด ต้องเสร็จภายใน 30 วินาทีของ API Gateway และ timeout ของ Lambda |

## 2. Workload, environment และวิธีวัด (ทำซ้ำได้)

- **Environment:** ระบบจาก `scripts/deploy.sh`
  - Lambda Node.js 22 x86_64 อยู่ใน VPC
  - RDS PostgreSQL 16 `db.t4g.micro` single-AZ
  - HTTP API throttle 20 rps
  - us-east-1
- **Dataset:** สร้างแบบ deterministic (seed คงที่) แล้ว import ผ่าน API จริง
  - `generate_samples.py --students 1000` ได้ 1,000 คน 36,243 แถว 4 ไฟล์
  - บวกข้อมูลตัวอย่าง 9 คน
- **Load generator:** k6 จาก CloudShell (region เดียวกัน ลด noise ของเครือข่าย)
  - `constant-arrival-rate` 10 request/วินาที (ต่ำกว่า throttle)
  - warm-up 1 นาที แล้ว 3 รอบ รอบละ 2 นาที ใช้ median
- **Metrics:**
  - **Client:** k6 p50/p95/p99 เฉพาะ response 2xx (429 นับแยก) และ throughput
  - **Lambda:** Logs Insights จาก REPORT (duration, billed duration, init duration, memory ที่ใช้จริง)
  - **Application log:** ต่อ request มี `ms`, `dbMs`, `connectMs`, `queries`, `cacheHits`, `cold`
  - **RDS:** CPU, connections, CPU credit balance
- **Cold start:** `scripts/cold-start.sh` บังคับ execution environment ใหม่ 20 ครั้ง (เปลี่ยน env nonce) แล้วอ่าน `@initDuration`
- **ขีดจำกัด:** `perf/k6/step.js` เพิ่มโหลด 5→40 rps เพื่อหาจุดที่เริ่มได้ 429 (throttle) หรือชน concurrency ของ Lambda
- **การควบคุมตัวแปร**
  - วัดทุกขั้นใน environment, dataset และวันเดียวกัน
  - เปลี่ยนทีละอย่างผ่าน parameter ของ deploy (`--build`, `--cache-ttl`, `--memory`) จาก commit เดียวกัน
  - บันทึก `config.json` (git SHA, memory, cache TTL, ขนาด package) ทุกขั้น

## 3. สมมติฐานจากโค้ด (ก่อนวัด)

| สมมติฐาน | ที่มา |
|---|---|
| H1: path A ใช้เวลาส่วนใหญ่ใน DB (5 query ต่อ request: นักศึกษา, ผลการเรียน, curricula, หมวดเกณฑ์จบ, ชื่อวิชา) | instrumentation บนเครื่อง: `queries: 5` |
| H2: ข้อมูลเกณฑ์จบและชื่อวิชาเหมือนกันทุก request จึง cache ได้ ลดเหลือ 2 query | อ่านโค้ด `graduationProvider.ts` |
| H3: cold start มีส่วนของการโหลดโค้ด (zip 1.13 MB + `node_modules`) และการเชื่อม TLS ไป RDS | ขนาด package จาก `npm run package` |
| H4: memory มากขึ้นได้ CPU มากขึ้น อาจลด duration จนต้นทุนเท่าเดิมหรือถูกลง | Lambda จัด CPU ตามสัดส่วน memory |

## 4. การเปลี่ยนแปลงที่ทำ (ทีละขั้น)

| ขั้น | การเปลี่ยนแปลง | ประเภท | ไฟล์ |
|---|---|---|---|
| 0. baseline | tsc + `node_modules`, ไม่มี cache, 512 MB | — | `--build tsc --cache-ttl 0 --memory 512` |
| 1. esbuild | รวมโค้ดเป็น bundle เดียว minify ไม่มี `node_modules` (zip 620 KB เทียบ 1,130 KB) | Implementation/packaging | `backend/scripts/package.mjs --bundle` |
| 2. cache | cache ข้อมูลอ้างอิงใน module scope ของ Lambda (TTL 300 s): curricula, รายวิชา, เกณฑ์จบ, ชื่อวิชา + `Cache-Control: public, max-age=300` บน GET สาธารณะ + editor ใช้ `?fresh=1` | Implementation/architecture | `backend/src/lib/cache.ts`, providers, `lib/http.ts` |
| 3. memory | 256 / 512 / 1024 MB | Configuration | template parameter `MemorySize` |

## 5. Architecture decision records

### ADR-V6-1 · วัด critical path ด้วย k6 + CloudWatch ภายใต้ระเบียบวัดเดียวกัน

**ทางเลือก**
- JMeter: หนักกว่าและรันใน CloudShell ไม่สะดวก
- Artillery: ต้องติดตั้ง Node package เพิ่ม
- **k6:** binary เดียว script เป็น JS export ผลเป็น JSON ได้

ใช้ k6 ร่วมกับ Logs Insights เพื่อแยกเวลาฝั่ง server (DB เทียบกับ compute) ออกจากเครือข่าย

### ADR-V6-2 · Bundle ด้วย esbuild

**ทางเลือก**
- Lambda layer สำหรับ `node_modules`: ไม่ลดขนาดรวมที่ต้องโหลด
- **esbuild:** เร็ว ไม่ต้อง config มาก ได้ไฟล์เดียว

**Trade-off**
- stack trace ใน log อ่านยากขึ้น (minify)
- ต้องคัดลอก `certs/` และ `migrations/` ไปไว้ข้าง bundle เอง

**จะเก็บไว้ก็ต่อเมื่อ** init duration ลดลงจริงตามผลวัด

### ADR-V6-3 · Cache ข้อมูลอ้างอิงใน Lambda + Cache-Control แทนการ precompute

**ทางเลือก**

| ทางเลือก | ปัญหาหรือข้อดี |
|---|---|
| (ก) precompute ผลตรวจจบตอน import (`graduation_results`) | ต้องคำนวณใหม่ทุกครั้งที่เกณฑ์หรือข้อมูลเปลี่ยน มีความซับซ้อนเรื่องความสด |
| (ข) ElastiCache | ต้องอยู่ใน VPC และมีค่าใช้จ่ายรายชั่วโมง |
| (ค) CloudFront | ใช้ไม่ได้ใน Learner Lab |
| (ง) **cache ใน memory ของ Lambda** | ไม่มีค่าใช้จ่ายเพิ่ม ใช้ได้กับทั้ง path A และ B |

**Trade-off**
- แต่ละ execution environment มี cache ของตัวเอง หลังแก้หลักสูตร environment อื่นอาจเห็นข้อมูลเก่าได้สูงสุด 5 นาที
  - environment ที่แก้จะล้าง cache ทันที
  - editor อ่านด้วย `?fresh=1` เสมอ
- ไม่ cache ข้อมูลส่วนบุคคล (นักศึกษา, ผลการเรียน)
- precompute ยกไปเป็น future work

### ADR-V6-4 · เลือก memory จากผลวัด

คำนวณต้นทุนต่อ 1,000 request = `billed duration × memory` เทียบกับ latency แล้วเลือกค่าที่ latency ผ่านเกณฑ์และต้นทุนต่ำ (เลือกหลังได้ผล)

### ADR-V6-5 · คุม connection ด้วย pool ขนาด 1 + concurrency ของ Lambda แทน RDS Proxy

RDS Proxy ต้องใช้ IAM role และมีค่าใช้จ่ายรายชั่วโมง ส่วน pool ขนาด 1 ต่อ execution environment ทำให้จำนวน connection ไม่เกิน concurrency ของ Lambda (Learner Lab มักได้ 10) ซึ่งต่ำกว่าขีดของ `db.t4g.micro`

## 6. ผลการวัด (เติมจาก `evidence/v6/` เท่านั้น)

### 6.1 Path A และ B (median ของ 3 รอบ, ms, เฉพาะ 2xx, 10 rps)

| ขั้น | A p50 | A p95 | A p99 | B p50 | B p95 | B p99 | 429/error % | หลักฐาน |
|---|---|---|---|---|---|---|---|---|
| 0 baseline | รอผลจริง | | | | | | | E15 |
| 1 esbuild | รอผลจริง | | | | | | | E16 |
| 2 cache | รอผลจริง | | | | | | | E17 |
| 3 memory 256 / 1024 | รอผลจริง | | | | | | | E18 |

### 6.2 เวลาฝั่ง server (Logs Insights)

| ขั้น | route | avg ms | avg dbMs | avg queries | avg cacheHits | หลักฐาน |
|---|---|---|---|---|---|---|
| baseline | `GET /graduation/students/{studentCode}` | รอผลจริง | | | | E15 |
| cache | `GET /graduation/students/{studentCode}` | รอผลจริง | | | | E17 |

### 6.3 Cold start (20 ครั้ง)

| ขั้น | ขนาด package | avg init ms | p95 init ms | avg request แรก ms | หลักฐาน |
|---|---|---|---|---|---|
| baseline (tsc) | 1,130 KB | รอผลจริง | | | E19 |
| esbuild | 620 KB | รอผลจริง | | | E19 |

### 6.4 ขีดจำกัด (step load) และการ import

- **จุดที่เริ่มได้ 429 หรือ latency พุ่ง:** รอผลจริง (E24)
- **Import 250 คนต่อไฟล์:** เวลาต่อไฟล์ รอผลจริง (`evidence/v6/import-*.log`)

### 6.5 Bottleneck ที่พบ

เขียนหลังได้ผล baseline โดยอ้างสัดส่วน `dbMs/ms`, จำนวน query, init duration และขีด throttle/concurrency

## 7. Cost model

ราคา us-east-1 ณ เวลาที่เขียน (ตรวจกับ AWS Pricing ก่อนใส่ในรายงาน):

| รายการ | ราคา |
|---|---|
| Lambda compute | $0.0000166667 / GB-s |
| Lambda requests | $0.20 / 1 ล้าน request |
| API Gateway HTTP API | $1.00 / 1 ล้าน request |
| RDS db.t4g.micro single-AZ | ~$0.016 / ชม. |
| RDS gp3 storage | ~$0.115 / GB-เดือน |
| Secrets Manager | $0.40 / secret-เดือน |
| CloudWatch alarm | $0.10 / alarm-เดือน |
| Public IPv4 | $0.005 / ชม. |

**ต้นทุนคงที่ต่อเดือน (ไม่ขึ้นกับจำนวนผู้ใช้, คำนวณจากราคา)**

| ส่วน | สูตร | ต่อเดือน |
|---|---|---|
| RDS | 0.016 × 730 + 20 GB × 0.115 | ≈ $14.0 |
| Secrets (2) + alarms (5) | 2 × 0.40 + 5 × 0.10 | ≈ $1.3 |
| เทียบ V4 | V4 มี public IPv4 บน RDS (0.005 × 730 ≈ $3.65) ซึ่ง V5 ตัดออก | −$3.65 |

**ต้นทุนแปรผันต่อ 1,000 request:**

```
Lambda = 1000 × (avgBilledMs/1000) × (memoryMB/1024) × 0.0000166667 + 1000 × 0.20/1e6
API    = 1000 × 1.00/1e6
```

ใส่ `avgBilledMs` จริงของแต่ละขั้นจาก `insights-lambda-report.json`:

| ขั้น | avgBilledMs | memory | Lambda / 1,000 req | API / 1,000 req |
|---|---|---|---|---|
| baseline | รอผลจริง | 512 | | $0.001 |
| esbuild + cache | รอผลจริง | 512 | | $0.001 |
| memory ที่เลือก | รอผลจริง | | | $0.001 |

**ข้อสังเกตเชิงต้นทุน:** ที่ปริมาณการใช้งานของสาขา (หลักพันถึงหลักหมื่น request ต่อเดือน) ต้นทุนคงที่ของ RDS ครองต้นทุนรวม การลด duration ของ Lambda ช่วยด้าน latency มากกว่าด้านเงิน

## 8. ข้อจำกัดของการทดลองและสิ่งที่ยังไม่ได้ยืนยัน

- **โหลด:** ทดสอบได้ไม่เกินขีด throttle (20 rps) และ concurrency ของบัญชี Learner Lab
- **เวลาวัด:** RDS แบบ burstable (t4g) วัดได้สั้นเท่านั้น จึงต้องดู CPU credit balance ประกอบ
- **Browser cache:** k6 ไม่มี HTTP cache จึงไม่ได้วัดผลของ `Cache-Control` ฝั่ง browser วัดแค่ฝั่ง server
- **Dataset:** เป็นข้อมูลสังเคราะห์ การกระจายเกรดอาจต่างจากของจริง
- **สิ่งที่ยังไม่ได้ทำ:** precompute ผลตรวจจบ, async import ผ่าน S3 + DLQ, arm64 (ยกเป็น future work)
