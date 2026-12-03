# Architecture V6 — Performance & Cost

กลุ่ม 12 · CS361 · ระบบข้อมูลหลักสูตรและตรวจสอบการสำเร็จการศึกษา

| | |
|---|---|
| คำถามของ V6 | ระบบติดขัดตรงไหน การเปลี่ยนแปลงช่วยได้จริงหรือไม่ และกระทบต้นทุนอย่างไร |
| สถานะ | **วัดครบแล้ว** บน AWS Learner Lab วันที่ 29–30 พ.ย. 2569 (23:46Z – 01:35Z) โค้ดจาก PR #144 (git `8f55bb5`) |
| Issues | #121–#127 (milestone V6) |
| หลักฐาน | E06–E13, E17 (`evidence/v6/`) |

> **กติกา:** ทุกตัวเลขในข้อ 6 และข้อ 7 คัดลอกหรือคำนวณจากไฟล์ใน `evidence/v6/` เท่านั้น การเปลี่ยนแปลงที่ไม่ช่วยรายงานตามจริง

## 1. Critical paths และเหตุผล

| Path | Request | เหตุผลจากการใช้งานจริง |
|---|---|---|
| **A. ตรวจสอบการสำเร็จการศึกษา** | `GET /graduation/students/{code}` (staff) 80% + `GET /graduation/me` (student) 20% | งานหลักของระบบ (FR4/FR5, TC1/TC2) ช่วงใกล้จบภาคมีคนใช้พร้อมกัน ข้อมูลเป็นของแต่ละคน จึง cache ที่ browser หรือ CDN ไม่ได้ ทุก request ต้องคำนวณใน Lambda และอ่าน DB (วัดได้ 6 query ต่อครั้ง ดูข้อ 6.2) |
| **B. อ่านหลักสูตรสาธารณะ** | `GET /curriculum/{id}`, `/curriculum/{id}/requirements` | หน้าที่ผู้ใช้ทั่วไปเปิดมากที่สุด (FR1) ไม่ต้อง login ข้อมูลเปลี่ยนน้อยมาก |
| **C. นำเข้าข้อมูลทะเบียน** | `POST /registrar/imports` (250 คน ~9,000 แถว ~1.7 MB) | request ที่หนักที่สุด ต้องเสร็จภายใน 30 วินาทีของ API Gateway และ timeout ของ Lambda |

## 2. Workload, environment และวิธีวัด (ทำซ้ำได้)

- **Environment:** ระบบจาก `scripts/deploy.sh` (หลัง rebuild ของ V5)
  - Lambda Node.js 22 x86_64 อยู่ใน VPC
  - RDS PostgreSQL 16.16 `db.t4g.micro` single-AZ
  - HTTP API throttle 20 rps, burst 40
  - us-east-1, Lambda concurrency ของบัญชี 1,000 (จาก spike `evidence/v5/spike.txt`)
- **Dataset:** สร้างแบบ deterministic (seed คงที่) แล้ว import ผ่าน API จริง
  - `generate_samples.py --students 1000` ได้ 1,000 คน 36,243 แถว 4 ไฟล์ (`evidence/v6/dataset.txt`)
  - บวกข้อมูลตัวอย่าง 9 คน
- **Load generator:** k6 v0.54.0 จาก CloudShell (region เดียวกัน ลด noise ของเครือข่าย)
  - `constant-arrival-rate` 10 request/วินาที (ต่ำกว่า throttle)
  - warm-up 1 นาที แล้ว 3 รอบ รอบละ 2 นาที ใช้ median
- **Metrics:**
  - **Client:** k6 p50/p95/p99 เฉพาะ response 2xx (429 นับแยก) และ throughput
  - **Lambda:** Logs Insights จาก REPORT (duration, billed duration, init duration, memory ที่ใช้จริง)
  - **Application log:** ต่อ request มี `ms`, `dbMs`, `connectMs`, `queries`, `cacheHits`, `cold`
  - **RDS:** CPU, connections, CPU credit balance
- **Cold start:** `scripts/cold-start.sh` บังคับ execution environment ใหม่ 20 ครั้ง (เปลี่ยน env nonce) แล้วอ่าน `@initDuration`
- **ขีดจำกัด:** `perf/k6/step.js` เพิ่มโหลด 5 → 10 → 20 → 30 → 40 rps (ขั้นละ 30 วินาที) ที่ `/curriculum/applied-cs/requirements`
- **การควบคุมตัวแปร**
  - วัดทุกขั้นใน environment และ dataset เดียวกัน ภายในช่วงเวลาต่อเนื่องประมาณ 2 ชั่วโมง
  - เปลี่ยนทีละอย่างผ่าน parameter ของ deploy (`--build`, `--cache-ttl`, `--memory`) จาก commit เดียวกัน
  - บันทึก `config.json` (git SHA, memory, cache TTL, ขนาด package) ทุกขั้น

## 3. สมมติฐานจากโค้ด (ก่อนวัด) และผลที่ได้

| สมมติฐาน | ที่มา | ผลวัดจริง |
|---|---|---|
| H1: path A ใช้เวลาส่วนใหญ่ใน DB (5 query ต่อ request: นักศึกษา, ผลการเรียน, curricula, หมวดเกณฑ์จบ, ชื่อวิชา) | instrumentation บนเครื่อง: `queries: 5` | **ยืนยัน** DB ใช้ 12.8 จาก 14.1 ms (~91%) แต่วัดได้ **6 query** เพราะมี insert ของ `usage_events` (FR9 ที่เพิ่มใน V7) อีก 1 ตัว |
| H2: ข้อมูลเกณฑ์จบและชื่อวิชาเหมือนกันทุก request จึง cache ได้ ลดเหลือ 2 query | อ่านโค้ด `graduationProvider.ts` | **ยืนยัน** ลดจาก 6 เหลือ 3 (ข้อมูลนักศึกษา 2 + usage 1) และ cacheHits = 2 |
| H3: cold start มีส่วนของการโหลดโค้ดและการเชื่อม TLS ไป RDS | ขนาด package | **ยืนยันบางส่วน** esbuild ลด init 18% แต่ request แรกหลัง cold start เท่าเดิม (~296 ms) เวลาส่วนนี้จึงอยู่ที่การเชื่อม DB ไม่ใช่การโหลดโค้ด |
| H4: memory มากขึ้นได้ CPU มากขึ้น อาจลด duration จนต้นทุนเท่าเดิมหรือถูกลง | Lambda จัด CPU ตามสัดส่วน memory | **ยืนยันบางส่วน** 1024 MB ลด billed duration 22% แต่ไม่พอชดเชย memory ที่เพิ่มเท่าตัว ต้นทุน compute จึงสูงขึ้น 56% |

## 4. การเปลี่ยนแปลงที่ทำ (ทีละขั้น)

| ขั้น | การเปลี่ยนแปลง | ประเภท | ค่าตั้ง |
|---|---|---|---|
| 0. baseline | tsc + `node_modules`, ไม่มี cache, 512 MB (package 338,546 B) | — | `--build tsc --cache-ttl 0 --memory 512` |
| 1. esbuild | รวมโค้ดเป็น bundle เดียว minify ไม่มี `node_modules` (package 188,426 B, −44%) | Implementation/packaging | `--build esbuild --cache-ttl 0 --memory 512` |
| 2. cache | cache ข้อมูลอ้างอิงใน module scope ของ Lambda (TTL 300 s): curricula, รายวิชา, เกณฑ์จบ, ชื่อวิชา + `Cache-Control: public, max-age=300` บน GET สาธารณะ + editor ใช้ `?fresh=1` | Implementation/architecture | `--build esbuild --cache-ttl 300 --memory 512` |
| 3. memory | 256 / 1024 MB (build และ cache เหมือนขั้น 2) | Configuration | `--memory 256`, `--memory 1024` |

ขนาด package คือ `CodeSize` ของ Lambda ที่ deploy จริง (`config.json`)

## 5. Architecture decision records

### ADR-V6-1 · วัด critical path ด้วย k6 + CloudWatch ภายใต้ระเบียบวัดเดียวกัน

**ทางเลือก**
- JMeter: หนักกว่าและรันใน CloudShell ไม่สะดวก
- Artillery: ต้องติดตั้ง Node package เพิ่ม
- **k6:** binary เดียว script เป็น JS export ผลเป็น JSON ได้

ใช้ k6 ร่วมกับ Logs Insights เพื่อแยกเวลาฝั่ง server (DB เทียบกับ compute) ออกจากเครือข่าย

**ผลที่ได้:** การแยกเวลาแบบนี้ทำให้เห็นว่า latency ฝั่ง client ~30 ms มีส่วนที่เป็นเครือข่ายและ API Gateway ~20 ms ซึ่งการปรับ Lambda ช่วยไม่ได้ (ข้อ 6.5)

### ADR-V6-2 · Bundle ด้วย esbuild

**ทางเลือก**
- Lambda layer สำหรับ `node_modules`: ไม่ลดขนาดรวมที่ต้องโหลด
- **esbuild:** เร็ว ไม่ต้อง config มาก ได้ไฟล์เดียว

**Trade-off**
- stack trace ใน log อ่านยากขึ้น (minify)
- ต้องคัดลอก `certs/` และ `migrations/` ไปไว้ข้าง bundle เอง

**จะเก็บไว้ก็ต่อเมื่อ** init duration ลดลงจริงตามผลวัด

**ผล: เก็บไว้** init ลดจาก 204 เป็น 168 ms (−18%) และ package เล็กลง 44% โดยไม่มีผลเสียด้าน latency ตอนปกติ แต่ผลต่อผู้ใช้น้อย เพราะ cold start เกิดแค่ 2–3 ครั้งต่อ ~8,300 invocation ที่ 10 rps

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

**ผล: เก็บไว้ เป็นการเปลี่ยนแปลงที่ได้ผลมากที่สุดของ V6** query ลดครึ่ง, Lambda billed −33%, หน้าสาธารณะ p50 −17% และ p99 −44% ฝั่ง client, RDS CPU เฉลี่ยลดจาก 6.9% เป็น 5.5%

### ADR-V6-4 · เลือก memory จากผลวัด

คำนวณต้นทุนต่อ 1,000 request = `billed duration × memory` เทียบกับ latency แล้วเลือกค่าที่ latency ผ่านเกณฑ์และต้นทุนต่ำ

| ค่า | ผลวัด | ตัดสิน |
|---|---|---|
| 256 MB | GB-s ต่ำสุด (3.15 ต่อ 1,000 req) แต่ Lambda p99 พุ่งเป็น 102 ms และ graduation p99 ฝั่ง client 122 ms เพราะได้ CPU น้อย | ไม่เลือก |
| **512 MB** | GB-s 5.06, Lambda p99 37 ms, graduation p99 84 ms | **เลือก** |
| 1024 MB | เร็วที่สุด (graduation p99 47 ms, Lambda p99 19 ms) แต่ GB-s 7.91 (+56% จาก 512) | ไม่เลือก |

**เหตุผลที่เลือก 512 MB:** latency เฉลี่ยฝั่งผู้ใช้ของ 512 กับ 1024 ต่างกันไม่เกิน 5 ms เพราะเวลาส่วนใหญ่อยู่ที่เครือข่าย ส่วน 512 มีต้นทุนต่อ request ต่ำกว่า และเป็นค่าเดียวกับที่ใช้วัดผลของ cache ส่วน 256 ประหยัดกว่าแต่ tail latency แย่ลงชัด

**Trade-off:** ยอมรับ p99 ของการตรวจการจบที่ 84 ms แทน 47 ms ถ้าต้องการ tail latency ต่ำกว่านี้ เปลี่ยนเป็น 1024 ได้ด้วย `deploy.sh --memory 1024` โดยต้นทุนเพิ่มน้อยมาก (ข้อ 7)

### ADR-V6-5 · คุม connection ด้วย pool ขนาด 1 + concurrency ของ Lambda แทน RDS Proxy

RDS Proxy ต้องใช้ IAM role และมีค่าใช้จ่ายรายชั่วโมง ส่วน pool ขนาด 1 ต่อ execution environment ทำให้จำนวน connection เท่ากับจำนวน environment ที่ยังมีชีวิตอยู่

**สิ่งที่วัดได้ (ต้องระวัง):**
- ตอนโหลดคงที่ 10 rps ใช้ connection สูงสุด 2–5
- แต่หลัง deploy หรือบังคับ cold start ซ้ำ ค่าสูงสุดขึ้นเป็น 11 และ 20 เพราะ environment เก่ายังถือ connection ค้างไว้จนกว่า Lambda จะเก็บคืน
- concurrency ของบัญชีนี้คือ 1,000 ไม่ใช่ 10 ตามที่สมมติไว้ตอนออกแบบ จึงไม่มีอะไรจำกัดจำนวน connection ถ้าโหลดสูงจริง

**การตัดสินใจ:** คงไว้สำหรับ Learner Lab เพราะโหลดจริงไม่ถึงจุดเสี่ยง แต่ใส่เป็น future work: ตั้ง reserved concurrency ของ `api` ให้ต่ำกว่า `max_connections` ของ RDS หรือใช้ RDS Proxy ในบัญชีจริง

## 6. ผลการวัด (จาก `evidence/v6/` เท่านั้น)

### 6.1 Path A และ B (median ของ 3 รอบ, ms, เฉพาะ 2xx, 10 rps)

| ขั้น | A p50 | A p95 | A p99 | B p50 | B p95 | B p99 | 429/error % | หลักฐาน |
|---|---|---|---|---|---|---|---|---|
| 0 baseline | 32.2 | 52.8 | 106.2 | 32.9 | 43.7 | 69.6 | 0 / 0 | E08 |
| 1 esbuild | 31.6 | 54.3 | 104.2 | 30.0 | 39.5 | 71.8 | 0 / 0 | E09 |
| 2 cache | 30.9 | 43.4 | 84.2 | **24.8** | **33.0** | **40.3** | 0 / 0 | E10 |
| 3a memory 256 | 30.2 | 52.1 | 122.4 | 24.4 | 34.0 | 46.5 | 0 / 0 | E11 |
| 3b memory 1024 | **26.0** | **34.6** | **46.8** | 23.8 | 31.8 | 36.7 | 0 / 0 | E11 |

แต่ละรอบส่ง request ได้ 1,200–1,201 ครั้ง ไม่มี request fail ในทุกขั้น

### 6.2 เวลาฝั่ง server (Logs Insights)

**ต่อ route (ค่าเฉลี่ย)**

| ขั้น | route | avg ms | avg dbMs | queries | cacheHits |
|---|---|---|---|---|---|
| baseline | `GET /graduation/students/{code}` | 14.1 | 12.8 | 6 | 0 |
| baseline | `GET /curriculum/{id}` | 11.3 | 10.2 | 4 | 0 |
| baseline | `GET /curriculum/{id}/requirements` | 14.1 | 13.4 | 6 | 0 |
| esbuild | `GET /graduation/students/{code}` | 13.4 | 11.9 | 6 | 0 |
| cache | `GET /graduation/students/{code}` | 10.9 | 9.8 | **3** | 2 |
| cache | `GET /curriculum/{id}` | 4.2 | 3.8 | **1** | 1 |
| cache | `GET /curriculum/{id}/requirements` | 4.1 | 3.8 | **1** | 1 |
| mem 1024 | `GET /graduation/students/{code}` | 7.1 | 6.4 | 3 | 2 |

query ที่เหลือ 1 ตัวในหน้าสาธารณะคือการบันทึก `usage_events` ของ FR9 (`backend/src/functions/api.ts:65`) ซึ่ง cache ตัดไม่ได้

**ทั้ง function (REPORT)**

| ขั้น | memory | invocations | avg ms | p99 ms | avg billed ms | memory ที่ใช้จริง | cold starts |
|---|---|---|---|---|---|---|---|
| baseline | 512 | 8,225 | 15.8 | 72.5 | 16.4 | 132 MB | 2 |
| esbuild | 512 | 8,405 | 14.5 | 74.0 | 15.1 | 127 MB | 3 |
| cache | 512 | 8,407 | 9.6 | 37.4 | 10.1 | 130 MB | 1 |
| mem 256 | 256 | 8,319 | 12.1 | 101.8 | 12.6 | 122 MB | 2 |
| mem 1024 | 1024 | 8,405 | 7.4 | 19.2 | 7.9 | 169 MB | 0 |

**RDS ระหว่างวัด**

| ขั้น | CPU เฉลี่ย / สูงสุด | connections สูงสุด |
|---|---|---|
| baseline | 7.1% / 8.6% | 4 |
| esbuild | 6.9% / 8.9% | 11 |
| cache | 5.5% / 6.3% | 20 |
| mem 256 | 5.6% / 6.4% | 5 |
| mem 1024 | 5.3% / 6.5% | 2 |

### 6.3 Cold start (บังคับ 20 ครั้งต่อ configuration)

| ขั้น | ขนาด package | avg init ms | p95 init ms | avg request แรก ms | p95 request แรก ms | หลักฐาน |
|---|---|---|---|---|---|---|
| baseline (tsc) | 338,546 B | 204.3 | 219.5 | 296.0 | 323.7 | E12 |
| esbuild | 188,426 B | 167.7 | 179.9 | 296.8 | 319.0 | E12 |

### 6.4 ขีดจำกัด (step load) และการ import

- **Step load** (5 → 40 rps ใน 2.5 นาที, ค่าตั้ง cache + 1024 MB, `evidence/v6/step/`)
  - request ทั้งหมด 2,624 ได้ **200 = 2,066 / 429 = 558 (21%) / 5xx = 0**
  - request ที่สำเร็จยังเร็วเท่าเดิม: p50 23.6 ms, p95 32.2 ms, p99 40.1 ms
  - ระบบเริ่มตอบ 429 เมื่อโหลดเกิน throttle 20 rps (burst 40) ของ API Gateway ตามที่ตั้งไว้ Lambda และ RDS ไม่ได้เป็นตัวจำกัด
- **Import 250 คนต่อไฟล์** (path C, ค่าตั้ง baseline, `evidence/v6/import-20261129T234350Z.log`)
  - 4 ไฟล์ ไฟล์ละ ~9,000 แถว 1.7 MB ใช้เวลา 2.98 / 1.78 / 2.08 / 1.87 s (ไฟล์แรกรวม cold start)
  - rejected 0 ทุกไฟล์ และเร็วกว่า timeout 30 s ของ API Gateway มากกว่า 10 เท่า

### 6.5 Bottleneck ที่พบ

1. **จำนวนรอบที่ query DB:** ตอน baseline เวลาใน Lambda ~90% อยู่ใน DB ทั้งที่ RDS CPU ไม่ถึง 9% เวลาที่เสียไปจึงเป็นเวลาไปกลับของแต่ละ query ไม่ใช่เพราะ DB ทำงานหนัก จุดนี้แก้ได้ด้วย cache (ข้อ ADR-V6-3)
2. **เครือข่ายและ API Gateway:** latency ฝั่ง client (~25–32 ms) สูงกว่าเวลาใน Lambda (~4–14 ms) อยู่ ~20 ms คงที่ทุกขั้น ส่วนนี้การปรับ Lambda ช่วยไม่ได้
3. **CPU ของ Lambda กำหนด tail latency:** p99 ขึ้นลงตาม memory (256 MB: 102 ms, 512: 37 ms, 1024: 19 ms) ทั้งที่ memory ที่ใช้จริงไม่ถึง 170 MB
4. **Cold start อยู่ที่การเชื่อม DB:** request แรกใช้ ~296 ms เท่ากันทั้ง tsc และ esbuild แม้ init จะลดลง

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
| **รวม** | | **≈ $15.3** |
| เทียบ V4 | V4 มี public IPv4 บน RDS (0.005 × 730 ≈ $3.65) ซึ่ง V5 ตัดออก | −$3.65 |

**ต้นทุนแปรผันต่อ 1,000 request:**

```
Lambda = 1000 × (avgBilledMs/1000) × (memoryMB/1024) × 0.0000166667 + 1000 × 0.20/1e6
API    = 1000 × 1.00/1e6 = $0.001
```

ใช้ `avgBilledMs` จริงของแต่ละขั้นจาก `insights-lambda-report.json`:

| ขั้น | avg billed ms | memory | GB-s | Lambda compute | Lambda + request | รวม API | ต่อ 100,000 request |
|---|---|---|---|---|---|---|---|
| baseline | 16.41 | 512 | 8.21 | $0.000137 | $0.000337 | $0.00134 | $0.134 |
| esbuild | 15.08 | 512 | 7.54 | $0.000126 | $0.000326 | $0.00133 | $0.133 |
| **cache (ค่าที่ใช้)** | 10.12 | 512 | 5.06 | $0.000084 | $0.000284 | $0.00128 | **$0.128** |
| mem 256 | 12.61 | 256 | 3.15 | $0.000053 | $0.000253 | $0.00125 | $0.125 |
| mem 1024 | 7.91 | 1024 | 7.91 | $0.000132 | $0.000332 | $0.00133 | $0.133 |

**ข้อสังเกตเชิงต้นทุน**
- ในต้นทุนแปรผัน **API Gateway ($1/ล้าน) แพงกว่า Lambda compute** ทุกค่าตั้ง เช่น ค่าตั้งที่ใช้ API คิดเป็น 78% ของต้นทุนต่อ request
- ที่ 100,000 request ต่อเดือน ต้นทุนแปรผันรวม ~$0.13 เทียบกับต้นทุนคงที่ ~$15.3 **RDS จึงเป็นต้นทุนเกือบทั้งหมดของระบบ**
- cache ลดค่า Lambda compute 38% จาก baseline แต่ลดต้นทุนรวมต่อ request แค่ 4% ประโยชน์หลักของ cache จึงเป็นด้าน latency และภาระของ DB ไม่ใช่ด้านเงิน
- การลดต้นทุนอย่างมีนัยสำคัญต้องแก้ที่ RDS เช่น หยุด RDS นอกเวลาใช้งาน หรือใช้ Aurora Serverless v2 ที่ลดขนาดได้ในบัญชีจริง

## 8. ข้อจำกัดของการทดลองและสิ่งที่ยังไม่ได้ยืนยัน

- **โหลด:** ทดสอบได้ไม่เกินขีด throttle (20 rps) ที่ตั้งไว้เอง ยังไม่รู้ว่า Lambda และ RDS จะรับได้เท่าไรถ้ายกเลิก throttle
- **วัดค่าตั้งละ 1 ชุด (3 รอบ):** ความต่างระดับ 1–2 ms ระหว่างขั้นอยู่ในช่วง noise (p50 ระหว่างรอบในขั้นเดียวกันแกว่ง 29–33 ms) สรุปได้ชัดเฉพาะจำนวน query, เวลาใน Lambda, init duration และ p99
- **การวัดถูกขัดจังหวะ 1 ครั้ง:** mem 1024 รอบแรกหยุดเพราะ Lab session หมดเวลา ระหว่าง scenario public รอบที่ 1 เก็บผลไว้ที่ `evidence/v6/mem1024-interrupted/` แล้ววัดใหม่ทั้งชุดในค่าตั้งเดิม (ไม่ได้วัดซ้ำเพื่อหาตัวเลขที่ดีกว่า)
- **RDS burstable:** CPU credit balance ต่ำ (1–4.7) เพราะ instance เพิ่งสร้างใหม่ตอน rebuild แต่ CPU ระหว่างวัดต่ำกว่า baseline 10% ของ t4g.micro ตลอด จึงไม่ได้ถูกจำกัด
- **Cold start วัดเฉพาะ baseline และ esbuild:** ขั้น cache และ memory ไม่ได้บังคับ cold start
- **Browser cache:** k6 ไม่มี HTTP cache จึงไม่ได้วัดผลของ `Cache-Control` ฝั่ง browser วัดแค่ฝั่ง server
- **Dataset:** เป็นข้อมูลสังเคราะห์ การกระจายเกรดอาจต่างจากของจริง
- **รหัสใน dataset ชนกับนักศึกษาทดสอบ:** generator สร้างรหัสเป็น `{ปีเข้า-2500}0965{ลำดับ}` จึงได้ 6609650016 และ 6609650017 ซ้ำกับนักศึกษาทดสอบ ข้อมูลสองคนนี้ถูกแทนด้วยข้อมูลสังเคราะห์ตลอดการวัด (ไม่กระทบตัวเลข performance เพราะเป็นนักศึกษาสังเคราะห์ปกติ 2 คนใน 1,000) พบตอน e2e หลัง restore drill 1 ธ.ค. และแก้ข้อมูลกลับด้วยการ import แถวเดิม (ดู E14)
- **ผลข้างเคียงต่อ FR9:** traffic จาก k6 ถูกนับใน `usage_events` ด้วย ตัวเลขสถิติหลังวัดจึงไม่ได้สะท้อนการใช้งานจริงของผู้ใช้
- **สิ่งที่ยังไม่ได้ทำ:** precompute ผลตรวจจบ, async import ผ่าน S3 + DLQ, arm64, reserved concurrency (ยกเป็น future work)
