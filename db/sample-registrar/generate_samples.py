#!/usr/bin/env python3
"""
Generate synthetic registrar exports for local testing and user tests (TC1/TC2).

No real student data exists for this project, and real transcripts are personal data, so these
files are prepared records that follow the registrar CSV contract (document/v4/registrar-csv-contract.md).
Study plans follow the official curriculum document (หลักสูตรปี 2566.pdf, section 4.3.2.3).

Usage:  python generate_samples.py            (writes the CSV files next to this script)
        python generate_samples.py --students 1000 --out ../../perf/data   (V6 load-test dataset)
Testers sign in with the shared example accounts; do not put real emails in these files.

The --students mode writes N synthetic students split into files of --chunk students (default
250) so each upload stays under the API's 5 MB request limit. Output is deterministic (fixed
seed), so every measurement run imports the same data.
"""
import argparse
import csv
import os
import random

HERE = os.path.dirname(os.path.abspath(__file__))
AS_OF = (2569, 1)

HEADER = ['student_code', 'full_name', 'email', 'curriculum_code', 'plan', 'enrollment_year',
          'advisor_email', 'academic_status', 'financial_status', 'outstanding_amount', 'gpax',
          'regular_semesters', 'course_code', 'academic_year', 'semester', 'grade', 'credits']

CREDITS = {'CS303': 2, 'CS304': 2, 'CS403': 4, 'CS404': 4}
POINTS = {'A': 4, 'B+': 3.5, 'B': 3, 'C+': 2.5, 'C': 2, 'D+': 1.5, 'D': 1, 'F': 0}

# (year of study, semester) -> courses
APPLIED_PROJECT = {
    (1, 1): ['CS100', 'CS101', 'CS102', 'TU100', 'TU101', 'TU108', 'ST216'],
    (1, 2): ['CS111', 'MA211', 'TU103', 'LAS101', 'TU106', 'TU109', 'EL105'],
    (2, 1): ['CS180', 'CS216', 'CS233', 'CS240', 'CS261', 'EL295', 'ST329'],
    (2, 2): ['CS234', 'CS232', 'CS251', 'CS262', 'CS271', 'EL395', 'TU201'],
    (3, 1): ['CS263', 'CS264', 'CS301', 'CS361', 'CS364'],
    (3, 2): ['CS303', 'CS305', 'CS362', 'CS363', 'CS367'],
    (4, 1): ['CS403', 'CS246', 'CS287'],
}
APPLIED_COOP = {
    (1, 1): APPLIED_PROJECT[(1, 1)],
    (1, 2): APPLIED_PROJECT[(1, 2)],
    (2, 1): APPLIED_PROJECT[(2, 1)],
    (2, 2): APPLIED_PROJECT[(2, 2)],
    (2, 3): ['CS246', 'CS287'],
    (3, 1): ['CS263', 'CS264', 'CS361', 'CS364'],
    (3, 2): ['CS301', 'CS305', 'CS362', 'CS363', 'CS367'],
    (3, 3): ['CS304'],
    (4, 1): ['CS404'],
}
CIS_PROJECT = {
    (1, 1): ['CS100', 'CS101', 'CS102', 'TU100', 'TU103', 'EL105', 'ST216'],
    (1, 2): ['CS111', 'MA211', 'TU101', 'LAS101', 'TU106', 'TU109', 'TU201'],
    (2, 1): ['CS180', 'CS213', 'CS221', 'CS240', 'CS261', 'EL295', 'ST329'],
    (2, 2): ['CS217', 'CS222', 'CS232', 'CS242', 'CS251', 'CS271', 'EL395'],
    (3, 1): ['CS223', 'CS241', 'CS301', 'CS331', 'TU108'],
    (3, 2): ['CS303', 'CS305', 'CS314', 'CS332', 'CS372'],
    (4, 1): ['CS403', 'CS246', 'CS287'],
}

ADVISOR_A = 'advisor.a@example.ac.th'
ADVISOR_B = 'advisor.b@example.ac.th'


def student(code, name, curriculum, plan, enrolled, advisor, plan_map, grade='B+', overrides=None,
            drop_terms=(), extra=None, financial='clear', outstanding='', status='normal',
            semesters=None, upto=None):
    """Build the rows of one student. overrides: course -> grade; extra: [(course, y, s, grade)]."""
    overrides = overrides or {}
    rows, regular = [], set()
    for (year_of_study, sem), courses in sorted(plan_map.items()):
        academic_year = enrolled + year_of_study - 1
        if upto and (academic_year, sem) > upto:
            continue
        if (academic_year, sem) in drop_terms:
            continue
        if sem in (1, 2):
            regular.add((academic_year, sem))
        for c in courses:
            rows.append((c, academic_year, sem, overrides.get(c, grade)))
    for c, y, s, g in extra or []:
        rows.append((c, y, s, g))
    graded = [(c, g) for c, _, _, g in rows if g in POINTS]
    total = sum(CREDITS.get(c, 3) for c, _ in graded)
    gpax = sum(POINTS[g] * CREDITS.get(c, 3) for c, g in graded) / total if total else 0
    sem_count = semesters if semesters is not None else len(regular)
    base = [code, name, f's{code}@student.example.ac.th', curriculum, plan, enrolled, advisor,
            status, financial, outstanding, f'{gpax:.2f}', sem_count]
    return [base + [c, y, s, g, CREDITS.get(c, 3)] for c, y, s, g in rows]


def main_batch():
    out = []
    # 1. Meets every condition (TC1 happy path).
    out += student('6609650011', 'นายกิตติ ครบถ้วน', 'applied-cs', 'โครงงาน', 2566, ADVISOR_A, APPLIED_PROJECT)
    # 2. Short in two categories: CS367 failed (major) and only one free elective.
    out += student('6609650012', 'นางสาวขวัญ ยังไม่ครบ', 'applied-cs', 'สหกิจศึกษา', 2566, ADVISOR_A, APPLIED_COOP,
                   overrides={'CS367': 'F', 'CS287': 'W'})
    # 3. Credits complete but CS102 below C.
    out += student('6609650013', 'นายคมสัน เกรดซี', 'applied-cs', 'โครงงาน', 2566, ADVISOR_A, APPLIED_PROJECT,
                   overrides={'CS102': 'D+'})
    # 4. Average of the 8 core courses below 2.00 (C in CS101/102/111 but D elsewhere).
    out += student('6609650014', 'นางสาวจันทร์ เฉลี่ยต่ำ', 'applied-cs', 'โครงงาน', 2566, ADVISOR_B, APPLIED_PROJECT,
                   overrides={'CS100': 'D', 'CS101': 'C', 'CS102': 'C', 'CS111': 'C', 'CS232': 'D+',
                              'CS240': 'D', 'CS251': 'D+', 'CS261': 'D'})
    # 5. Co-op 2 still graded I (incomplete): result depends on data not yet available.
    out += student('6609650015', 'นายชยพล รอผล', 'applied-cs', 'สหกิจศึกษา', 2566, ADVISOR_B, APPLIED_COOP,
                   overrides={'CS404': 'I'})
    # 6. Registrar file lacks every record of 2568/2 (TC2: incomplete external data).
    out += student('6609650016', 'นางสาวดารา ข้อมูลขาด', 'cis-cs', 'โครงงาน', 2566, ADVISOR_A, CIS_PROJECT,
                   drop_terms=((2568, 2),), semesters=7)
    # 7. Academically complete but has outstanding debt.
    out += student('6609650017', 'นายธนา ค้างชำระ', 'cis-cs', 'โครงงาน', 2566, ADVISOR_B, CIS_PROJECT,
                   financial='outstanding', outstanding='12500.00')
    # 8. Over the 16 regular-semester limit (transferred into the 2566 curriculum).
    # Records span 17 regular semesters: the plan (2560-2563) plus withdrawn (W) enrolments afterwards.
    late_terms = [(y, s) for y in range(2563, 2569) for s in (1, 2) if (y, s) > (2563, 1)][:10]
    out += student('6009650018', 'นางสาวนภา เกินอายุความ', 'applied-cs', 'โครงงาน', 2560, ADVISOR_B, APPLIED_PROJECT,
                   semesters=17, extra=[('CS310', y, s, 'W') for y, s in late_terms])
    # 9. Second-year student, normal progress (not eligible yet, nothing missing).
    out += student('6709650020', 'นางสาวพิมพ์ ปีสอง', 'applied-cs', 'โครงงาน', 2567, ADVISOR_A, APPLIED_PROJECT,
                   upto=AS_OF)
    return out


def write(name, rows, header=HEADER):
    path = os.path.join(HERE, name)
    with open(path, 'w', newline='', encoding='utf-8') as f:
        w = csv.writer(f)
        if header:
            w.writerow(header)
        w.writerows(rows)
    print(f'{name}: {len(rows)} rows')


# Load-test student numbers start at sequence 1000 so they can never reuse a fixture student's code
# (66096500xx, 60096500xx, 67096500xx). The V6 measurements (29-30 Nov 2569) used sequence 0, which
# reused 6609650016 and 6609650017 and replaced those test students; --legacy-codes reproduces that dataset.
LOAD_CODE_OFFSET = 1000


def load_test_batch(n, seed=361, offset=LOAD_CODE_OFFSET):
    """N students across both configured curricula and plans, 20 advisors, varied progress."""
    if offset + n > 10000:
        raise SystemExit(f'--students {n} does not fit in the 4-digit sequence after offset {offset}')
    rng = random.Random(seed)
    grades = ['A', 'A', 'B+', 'B+', 'B', 'B', 'C+', 'C', 'D+', 'F', 'W']
    plans = [('applied-cs', 'โครงงาน', APPLIED_PROJECT), ('applied-cs', 'สหกิจศึกษา', APPLIED_COOP),
             ('cis-cs', 'โครงงาน', CIS_PROJECT)]
    out = []
    for i in range(n):
        curriculum, plan, plan_map = plans[i % len(plans)]
        enrolled = rng.choice([2565, 2566, 2566, 2566, 2567, 2568])
        code = f'{enrolled - 2500}0965{offset + i:04d}'
        overrides = {c: rng.choice(grades) for cs in plan_map.values() for c in cs if rng.random() < 0.15}
        financial = 'outstanding' if rng.random() < 0.05 else 'clear'
        rows = student(code, f'นักศึกษาทดสอบ {i:04d}', curriculum, plan, enrolled,
                       f'advisor{i % 20:02d}@example.ac.th', plan_map, grade=rng.choice(['A', 'B+', 'B']),
                       overrides=overrides, financial=financial,
                       outstanding='3500.00' if financial == 'outstanding' else '', upto=AS_OF)
        out.append(rows)
    return out


def write_load_test(n, out_dir, chunk, offset=LOAD_CODE_OFFSET):
    os.makedirs(out_dir, exist_ok=True)
    students = load_test_batch(n, offset=offset)
    fixtures = {r[0] for r in main_batch()}
    clash = sorted({s[0][0] for s in students} & fixtures)
    if clash:
        print(f'WARNING: load-test codes reuse fixture students {clash}; importing them replaces those test students')
    total = 0
    for k in range(0, n, chunk):
        rows = [r for s in students[k:k + chunk] for r in s]
        path = os.path.join(out_dir, f'load-students-{k // chunk + 1:02d}.csv')
        with open(path, 'w', newline='', encoding='utf-8') as f:
            w = csv.writer(f)
            w.writerow(HEADER)
            w.writerows(rows)
        total += len(rows)
        print(f'{path}: {min(chunk, n - k)} students, {len(rows)} rows, {os.path.getsize(path) // 1024} KB')
    print(f'total: {n} students, {total} rows')


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--students', type=int, help='write a load-test dataset of N students instead of the samples')
    ap.add_argument('--out', default=os.path.join(HERE, '..', '..', 'perf', 'data'))
    ap.add_argument('--chunk', type=int, default=250)
    ap.add_argument('--legacy-codes', action='store_true',
                    help='number load-test students from 0 (the exact V6 dataset; collides with fixtures)')
    args = ap.parse_args()
    if args.students:
        write_load_test(args.students, args.out, args.chunk, offset=0 if args.legacy_codes else LOAD_CODE_OFFSET)
        raise SystemExit(0)
    rows = main_batch()
    write('registrar_2569-1.csv', rows)
    # Partial batch: student 6609650011 has three invalid rows (so none of that student's rows apply);
    # student 6609650012 is valid and is applied.
    bad = [r[:] for r in rows[:3]]
    bad[0][15] = 'Z'                       # unknown grade
    bad[1][3] = 'unknown-curriculum'       # unknown curriculum code
    bad[2][16] = 'three'                   # non-numeric credits
    write('registrar_with_errors.csv', bad + [r for r in rows if r[0] == '6609650012'])
    # Broken file: wrong header, the whole batch fails and the previous snapshot stays.
    write('registrar_broken.csv', [['6609650011', 'x']], header=['id', 'name'])
