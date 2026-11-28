# User testing V4 — TC1 and TC2

Requirement: test with at least **3 real users in at least 2 roles**, covering:

- **TC1 (student):** a student checks whether they can graduate and understands what is still missing.
- **TC2 (instructor / staff):** an instructor or staff member checks a student whose registrar data is incomplete, and understands what the system can and cannot conclude.

Planned window: Wed 28 – Fri 30 Oct 2026, on the deployed system (Learner Lab). The local environment (`document/deploy/local-testing.md`) is the fallback if the lab is unavailable.

## 1. Participants

| # | Role | Who | Cognito group(s) | Signs in as / looks at |
|---|---|---|---|---|
| P1 | Instructor | อ.ศาตนาฎ (or another advisor) | `instructor` | advisor of the TC2 students |
| P2 | Instructor or staff | อ.วนิดา | `instructor` or `staff` | — |
| P3 | Staff | พี่ริน (programme office) | `staff` | registrar import + any student |
| P4 | Student | CS student volunteer | `student` | mapped to a synthetic record |
| P5 | Student | CS student volunteer | `student` | mapped to a synthetic record |

Real people sign in with their own university e-mail. Before the session, the facilitator copies one synthetic student row in the test CSV and replaces its `email` (and `advisor_email` for instructors) with the participant's real e-mail, then imports that file. No real grades are used.

## 2. Test data (synthetic, `db/sample-registrar/registrar_2569-1.csv`)

| Student | Case | Expected verdict | Used in |
|---|---|---|---|
| 6609650011 | complete record | ELIGIBLE | TC1 baseline |
| 6609650012 | missing category credits (CS367 F, CS287 W) | NOT_ELIGIBLE | **TC1-A** |
| 6609650013 | CS102 D+ (needs ≥ C) | NOT_ELIGIBLE | TC1-B |
| 6609650014 | 8-course average < 2.00 | NOT_ELIGIBLE | spare |
| 6609650015 | CS404 grade I (pending) | INCOMPLETE_DATA | TC2-B |
| 6609650016 | cis-cs, term 2/2568 missing | INCOMPLETE_DATA | **TC2-A** |
| 6609650017 | outstanding debt 12,500 THB | NOT_ELIGIBLE | TC1-C |
| 6009650018 | enrolled 2560, 17 regular semesters | NOT_ELIGIBLE | spare |
| 6709650020 | second-year student | NOT_ELIGIBLE | spare |

## 3. Session script (20–25 minutes per participant)

1. **Intro (2 min).** Purpose, think-aloud, "we test the system, not you", consent to note-taking and screenshots (no recording of faces).
2. **Sign-in (2 min).** Start at `index.html`, sign in with the university account. Note any confusion.
3. **Tasks** (below) without help. The facilitator only reads the task card.
4. **Questions (5 min)** in §5.
5. **Debrief.** Answer their questions; note suggestions.

### TC1 — student tasks

| Task | Card read to participant | Success criteria |
|---|---|---|
| TC1-A | "Can you graduate now? If not, what exactly is missing?" | States the verdict and names the failing category and credit gap within 2 min, without scrolling the whole category table |
| TC1-B | (record switched to 6609650013) "Your friend says they have enough credits. Why does the system still say no?" | Finds the minimum-grade rule for CS102 |
| TC1-C | (record switched to 6609650017) "Is there anything other than courses stopping you?" | Finds the debt condition and the amount |
| TC1-D | "How up to date is this information, and who do you contact if it is wrong?" | Reads the as-of term / import time and the contact text |
| TC1-E | "Without signing in, find how many credits the programme needs and the maximum study duration." | Uses `program.html#requirements` or Q&A |

### TC2 — instructor / staff tasks

| Task | Card | Success criteria |
|---|---|---|
| TC2-A | "Check student 6609650016. Can the system say whether they graduate? Why not?" | Says the result is incomplete, names missing term 2/2568, understands that the shown numbers may change |
| TC2-B | "Check 6609650015. What is pending?" | Finds CS404 grade I as pending |
| TC2-C (instructor) | "Open a student who is not your advisee." | Sees the "not your advisee" message, not someone else's data |
| TC2-D (staff) | "Import `registrar_with_errors.csv`. What happened to each student?" | Explains partial import: one student updated, one kept old data, can name the bad rows |
| TC2-E (staff) | "Import the same file again." | Understands the duplicate message; nothing changed |

## 4. Observation sheet (one per participant)

| Task | Completed (Y / with help / N) | Time | Errors / hesitations | Quote | Severity (1 cosmetic – 4 blocker) |
|---|---|---|---|---|---|
| | | | | | |

## 5. Questions after the tasks (1 = strongly disagree … 5 = strongly agree)

1. I understood whether I (the student) can graduate.
2. I understood what is missing and what to do next.
3. I could tell how up to date the data was.
4. When data was missing, the system made that clear instead of giving a wrong answer.
5. I would trust this result enough to act on it.
6. Pages were easy to read on my device.
7. Open: what was confusing? What would you change first?

## 6. Results (fill in after the sessions)

| Participant | Role | Tasks passed | Main issues | Changes made |
|---|---|---|---|---|
| P1 | | | | |
| P2 | | | | |
| P3 | | | | |
| P4 | | | | |
| P5 | | | | |

Summary of findings → fixes (with commit/issue links) → re-test notes. Evidence (screenshots, completed sheets) goes in `document/v4/evidence/`.
