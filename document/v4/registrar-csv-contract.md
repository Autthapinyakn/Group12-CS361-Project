# Registrar CSV contract (V4)

This is the data-exchange contract between the registrar's export and the graduation system (FR6). It is enforced by `backend/src/domain/registrarCsv.ts` and tested in `backend/test/registrarCsv.test.ts`. Sample files are in `db/sample-registrar/`.

## 1. Delivery

| Item | Rule |
|---|---|
| Channel (V4) | Staff upload the file on `registrar-import.html`, which calls `POST /registrar/imports` (staff role only) |
| Channel (V6, planned) | Presigned upload to a private S3 bucket, processed by an import worker |
| Frequency | At least once per term, after grades are final; extra files at any time (for example corrections) |
| Encoding | UTF-8, BOM optional; RFC 4180 CSV (comma, double-quote quoting, CRLF or LF) |
| Size | ≤ 5 MB per file (Lambda's synchronous payload limit is 6 MB); split larger exports by curriculum or year |
| "As of" term | Chosen by staff at upload (`asOfYear` in Buddhist Era, `asOfSemester` 1, 2 or 3). It is the last term whose grades the file contains |

## 2. Columns

One row per course record. Student fields repeat on every row of that student and must be identical on each. A student with no course yet may appear on a single row with the five course columns empty. Column order does not matter; names are case-insensitive; extra columns are ignored.

| Column | Required | Format / allowed values | Used for |
|---|---|---|---|
| `student_code` | yes | 10 digits | key |
| `full_name` | yes | text ≤ 255 | display |
| `email` | no | e-mail; must equal the student's university (Cognito) e-mail | student sign-in matching (ADR-9) |
| `curriculum_code` | yes | a code in `curricula.code`: `applied-cs`, `cis-cs`, `cnc` | rules to apply |
| `plan` | no | study plan as in the curriculum, e.g. `โครงงาน`, `สหกิจศึกษา` | plan-specific categories (2.1.3.x) |
| `enrollment_year` | yes | BE year 2500–2700 | expected terms |
| `advisor_email` | no | e-mail | instructor scope |
| `academic_status` | no (default `normal`) | `normal`, `on_leave`, `retired`, `graduated` | status check |
| `financial_status` | no (default `unknown`) | `clear`, `outstanding`, `unknown` | debt check (`unknown` → INCOMPLETE_DATA) |
| `outstanding_amount` | no | number ≥ 0 (THB) | shown to the student |
| `gpax` | no | 0.00–4.00 | GPAX check (computed from grades if empty) |
| `regular_semesters` | no | whole number 0–40; regular semesters enrolled, excluding summer and leave | 16-semester limit, missing-term detection |
| `course_code` | with a course | letters + 3 digits, e.g. `CS361` (spaces removed, upper-cased) | category mapping |
| `academic_year` | with a course | BE year | term |
| `semester` | with a course | `1`, `2`, `3` (summer) | term |
| `grade` | with a course | `A`, `B+`, `B`, `C+`, `C`, `D+`, `D`, `F`, `S`, `U`, `W`, `I`, `IP` | pass / fail / pending |
| `credits` | with a course | number ≥ 0 | credit totals |

Header line (copy exactly):

```
student_code,full_name,email,curriculum_code,plan,enrollment_year,advisor_email,academic_status,financial_status,outstanding_amount,gpax,regular_semesters,course_code,academic_year,semester,grade,credits
```

## 3. Semantics

1. **Full snapshot per student.** A file must contain *all* course records of every student it mentions. Importing a student replaces that student's records completely (records that disappeared are deleted). Students not in the file are untouched.
2. **All-or-nothing per student.** If any row of a student is invalid, none of that student's rows are applied, because a partial transcript would give a wrong result. Other students in the file still apply → batch status `partial`.
3. **Never move backwards.** If the database already holds data for a student from a *later* as-of term, that student is skipped with a message.
4. **Idempotent.** The SHA-256 of the file text identifies it. Uploading the same file again returns `409 duplicate` and changes nothing. A file that failed completely can be uploaded again after fixing.
5. **Retakes.** The same course in different terms is allowed (credits counted once, best grade used for minimum-grade rules). The same course twice in the same term is an error.
6. **Unknown course codes** are accepted (the registrar may know courses the catalogue does not); they can only count as free electives.

## 4. Responses

| Outcome | HTTP | Batch status | Data changed |
|---|---|---|---|
| Every row valid | 201 | `applied` | yes, all students in the file |
| Some students invalid or skipped | 201 | `partial` | yes, valid students only; errors listed per row |
| Wrong header, empty file, or no valid student | 422 | `failed` | no |
| Same file already applied | 409 | (earlier batch returned) | no |
| Not staff | 403 | — | no |

Row errors are stored with the batch (first 200) as `{ line, studentCode, field, message }` and shown on the import page and in the import history.

## 5. Sample files

| File | Purpose | Expected result |
|---|---|---|
| `registrar_2569-1.csv` | 9 students, term 1/2569, covering TC1/TC2 cases | `applied`, 366 rows |
| `registrar_with_errors.csv` | one student with 3 bad rows + one valid student | `partial` |
| `registrar_broken.csv` | wrong header | `failed`, nothing changed |

Regenerate them with `python db/sample-registrar/generate_samples.py`. Expected verdicts per student are listed in `document/v4/user-testing-v4.md` and asserted in `backend/test/graduationAudit.test.ts`.
