# V6 — วิธีวัด Performance และ Cost

ทุกขั้นรันจาก **AWS CloudShell** บนระบบที่ deploy ด้วย `scripts/deploy.sh`

ผลทั้งหมดถูกเขียนลง `evidence/v6/<ชื่อขั้น>/` ร่วมกับค่าตั้งของรอบนั้น (git SHA, memory, cache TTL, ขนาด package) เพื่อให้เทียบ before–after ได้อย่างยุติธรรม

**ห้ามแก้ตัวเลขในไฟล์ผล** ถ้าผลออกมาไม่ดีให้รายงานตามจริง

## Critical paths

| Path | เส้นทาง | เหตุผล |
|---|---|---|
| A. ตรวจการจบ | `GET /graduation/students/{code}` (staff) 80% + `GET /graduation/me` (student) 20% | งานหลักของระบบ (FR4/FR5) query DB มากที่สุด (5 query ต่อ request ตอนเริ่ม) และเป็นข้อมูลส่วนบุคคลจึง cache ที่ browser ไม่ได้ |
| B. อ่านหลักสูตรสาธารณะ | `GET /curriculum/{id}` และ `/requirements` | หน้าที่ผู้ใช้ทั่วไปเปิดบ่อยที่สุด (FR1) และไม่ต้อง login |
| C. นำเข้าข้อมูลทะเบียน | `POST /registrar/imports` 250 คนต่อไฟล์ | request ที่หนักที่สุด ต้องไม่เกิน timeout 30 วินาทีของ API Gateway |

## เตรียมครั้งเดียว

```bash
# 1) ติดตั้ง k6 (binary ทางการจาก GitHub ของ Grafana) ลง ~/bin
mkdir -p ~/bin && curl -sL https://github.com/grafana/k6/releases/download/v0.54.0/k6-v0.54.0-linux-amd64.tar.gz \
  | tar xz --strip-components=1 -C ~/bin k6-v0.54.0-linux-amd64/k6 && ~/bin/k6 version

# 2) สร้าง dataset 1,000 คน (deterministic, seed คงที่) แล้ว import ผ่าน API (วัด path C ไปด้วย)
python3 db/sample-registrar/generate_samples.py --students 1000 --out perf/data
scripts/import-csv.sh --k6-codes perf/data/load-students-*.csv      # log -> evidence/v6/import-*.log
```

รหัสนักศึกษาของ dataset เริ่มที่ลำดับ 1000 (เช่น `6609651000`) จึงไม่ทับนักศึกษาทดสอบ ผลวัด V6 (29–30 พ.ย. 2569) ใช้ dataset รุ่นก่อนที่เริ่มลำดับ 0 ซึ่งทับ 6609650016, 6609650017 และ 6709650020 ถ้าจะสร้าง dataset ชุดนั้นซ้ำให้ตรงทุก byte ให้เพิ่ม `--legacy-codes`

ต้องมีผู้ใช้ทดสอบจาก `scripts/seed-users.sh` (`staff@example.ac.th`, `s6609650016@student.example.ac.th`) และข้อมูลตัวอย่าง (`deploy.sh --seed-sample`)

## ลำดับการวัด (ทำต่อเนื่องในวันเดียวกัน บน environment และ dataset เดียวกัน)

เปลี่ยน**ทีละอย่าง** แต่ละขั้นใช้ `perf-run.sh` ซึ่งมีขั้นตอนดังนี้:
1. warm-up 1 นาที (ไม่นับผล)
2. รันแต่ละ scenario 3 รอบ รอบละ 2 นาที ที่ 10 request/วินาที (ต่ำกว่า throttle 20 rps)
3. ใช้ median ของ 3 รอบ
4. latency นับเฉพาะ response ที่สำเร็จ ส่วน 429 นับแยก
5. ดึง Logs Insights (Lambda REPORT + application log) และ RDS CPU/connections ของช่วงเวลาเดียวกัน

| ขั้น | คำสั่ง deploy | คำสั่งวัด |
|---|---|---|
| 1. baseline | `scripts/deploy.sh --build tsc --cache-ttl 0 --memory 512 --skip-tests` | `scripts/perf-run.sh baseline` + `scripts/cold-start.sh baseline 20` |
| 2. esbuild | `scripts/deploy.sh --build esbuild --cache-ttl 0 --memory 512 --skip-tests` | `scripts/perf-run.sh esbuild` + `scripts/cold-start.sh esbuild 20` |
| 3. cache | `scripts/deploy.sh --build esbuild --cache-ttl 300 --memory 512 --skip-tests` | `scripts/perf-run.sh cache` |
| 4. memory | `--memory 256` แล้ว `--memory 1024` (build และ cache เหมือนขั้น 3) | `scripts/perf-run.sh mem256`, `scripts/perf-run.sh mem1024` |
| ขีดจำกัด | (ค่าตั้งสุดท้าย) | `~/bin/k6 run -e API_URL=<api> --summary-export evidence/v6/step/step.json perf/k6/step.js` |

ใช้เวลาประมาณ 20 นาทีต่อขั้น (2 scenario × (1 + 3×2) นาที + query) ควรเริ่มเมื่อ session เหลือ ≥ 2 ชั่วโมง และ token มีอายุ 60 นาที (`perf-run.sh` ขอใหม่ทุกขั้น)

## อ่านผล

- `evidence/v6/<ขั้น>/median.txt`: p50/p95/p99 (ms) ของแต่ละ scenario
- `<scenario>-runN.json`: k6 summary ดิบของแต่ละรอบ
- `insights-app-requests.json`:
  - เวลาเฉลี่ยต่อ route
  - `avgDbMs` (เวลาใน DB), `avgQueries`, `avgCacheHits`
  - ใช้ระบุ bottleneck ว่าเวลาเกือบทั้งหมดอยู่ใน DB หรือไม่
- `insights-lambda-report.json`: duration, billed duration, จำนวน cold start, init duration, memory ที่ใช้จริง
- `insights-cold-start.json`: init duration และ request แรกของ execution environment ใหม่
- `rds-*.json`: CPU, connections, CPU credit ของ RDS ช่วงที่วัด
- `config.json`: ค่าตั้งของรอบนั้น

## คิดค่าใช้จ่าย (ใส่ใน `document/v6/architecture-v6.md`)

| ส่วน | สูตร |
|---|---|
| Lambda compute | `จำนวน request × avgBilledMs/1000 × memoryMB/1024 × $0.0000166667 ต่อ GB-s` |
| Lambda requests | `$0.20 ต่อ 1 ล้าน request` |
| API Gateway HTTP API | `$1.00 ต่อ 1 ล้าน request` |
| RDS db.t4g.micro | ราคาต่อชั่วโมงของ region × 730 (+ storage gp3 20 GB) เป็นต้นทุนคงที่หลักของระบบ |

ใช้ `avgBilledMs` จากผลจริงของแต่ละขั้น แล้วเทียบต้นทุนต่อ 1,000 request และต่อเดือนที่ปริมาณการใช้งานที่คาด (ระบุสมมติฐานให้ชัด)
