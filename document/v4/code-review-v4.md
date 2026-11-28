# Code review V4

Review of the V3 code base (`HEAD` = `d6226f5`, branch `docs/xlsx-v3`) against the V4 requirements, and the changes made. Line numbers in **Finding** refer to the V3 files (`git show d6226f5:<path>`). Severity: **High** = wrong result, security or blocks a requirement; **Medium** = reliability or maintainability problem that affects users; **Low** = quality.

## 1. Summary

| Area | High | Medium | Low |
|---|---|---|---|
| Backend | 4 | 4 | 2 |
| Database | 4 | 3 | 1 |
| Frontend | 6 | 5 | 3 |
| Repository / build | 1 | 2 | 1 |

Main outcomes: graduation pages now use registrar data instead of mock data; every private route is protected by Cognito JWT + role and scope checks; registrar import exists with idempotency and per-student validation; audit log is complete and append-only; deploy package went from 11 MB to 0.9 MB; frontend is one design system with shared layout and no `innerHTML` for API data.

## 2. Backend

| # | Sev. | Finding | Why it matters | Change | Verified by |
|---|---|---|---|---|---|
| B1 | High | `backend/handlers.ts` had only 5 public read handlers; the README listed 4 private routes (`/graduation/status/me`, `PUT /curriculum/.../courses/...`, …) that did not exist | FR4–FR8 could not work; documentation misled reviewers | New single Lambda `src/functions/api.ts` with 19 routes, internal router `src/lib/router.ts` | `auth.test.ts` router tests; manual role matrix |
| B2 | High | No authorization anywhere in the backend; nothing read JWT claims | Any caller could reach every function | `src/lib/auth.ts`: principal from `requestContext.authorizer.jwt.claims`, ID token only, verified e-mail only, exact group names, union of groups; `requireRole` on every private route; data scope (own record / advisees / all) | `auth.test.ts` (401/403 without DB); manual: instructor gets 403 for non-advisee |
| B3 | High | TLS to RDS used `rejectUnauthorized: false` (`postgresCourseProvider.ts:13`) | Connection open to man-in-the-middle | `src/lib/db.ts` verifies against the RDS CA bundle shipped in the package (`certs/rds-global-bundle.pem`); `DB_SSL=disable` only for local Docker | Local run; deploy check in guide §6 |
| B4 | High | No graduation logic at all (pages used mock data) | FR4/FR5 not met | Pure engine `src/domain/graduationAudit.ts`: 10 check types, category tree with multi-category courses, plan-specific and catch-all categories, retakes, pending grades, three-state verdict, missing-term detection | 9 synthetic students + cnc + retake + stale cases in `graduationAudit.test.ts` |
| B5 | Medium | `Access-Control-Allow-Origin: *` (`handlers.ts:10`) | Any site can read API responses with a user's token once private routes exist | Allow-list from `ALLOWED_ORIGINS`; `Vary: Origin`; API Gateway CORS in deployment | Local; guide §8 |
| B6 | Medium | Pool size not bounded per Lambda environment; error handler returned 500 for everything | Connection exhaustion under load; clients cannot tell "retry later" from "bug" | Pool `max: 1` (env `DB_POOL_MAX`), `statement_timeout` 8 s; `fromDatabaseError` maps unique/foreign-key/check violations to 409/400 and connection errors/timeouts to 503 | Stop DB → 503 with Thai message |
| B7 | Medium | No input validation on parameters | Bad input reached SQL as 500 errors | `requireString/Int/Number`, `optionalEmail`, UUID and course-code checks; JSON body parsing with 400 | Manual bad requests |
| B8 | Medium | No request logging | No evidence for failures or load tests | One JSON log line per request (route, status, duration, role) | CloudWatch Logs |
| B9 | Low | Wrong code names in comments in the provider; compiled `.js` committed next to `.ts` | Confusing; stale JS could be deployed | Sources in `src/`, build output in `dist/` (git-ignored); comments fixed | `npm run build` |
| B10 | Low | No tests, no typecheck script | Regressions unnoticed | `npm run typecheck` (src + tests), `npm test` with `node:test` via `tsx` (23 tests) | `npm test` → 23 pass |

## 3. Database

| # | Sev. | Finding | Why it matters | Change | Verified by |
|---|---|---|---|---|---|
| D1 | High | `students` keyed by `user_id` (`schema_v3.sql:72`) | Registrar data cannot be stored before the student signs in; no place for status/debt/GPAX | New `students` keyed by `student_code` with registrar fields; V3 table kept as `students_v3_legacy` | Migration applied twice (idempotent) |
| D2 | High | No tables for graduation rules, registrar records or import batches | FR4–FR6 impossible | `grad_requirement_categories` (tree, rule JSONB), `grad_requirement_courses` (course in many categories), `student_course_records` (retakes by term), `registrar_import_batches` (SHA-256, status, errors) | Seeds + import tests |
| D3 | High | `TU107` used in the study plan but never inserted; `import_workbook_edit.py` split prerequisites only on "หรือ" (`:166`), so "และ" (AND) became OR | Wrong prerequisites shown (e.g. CNC303 needs CNC301 **and** CNC235) | TU107 added; parser builds AND groups (`choice_group`), applies "ไม่ต่ำกว่า C" to its chain, protects "เคยศึกษา หรือ ศึกษาพร้อมกับ"; seed regenerated | Course dialog shows "CNC301 ≥ C **และ** CNC235 ≥ C" |
| D4 | High | `curriculum_edit_log` could be updated or deleted, had no actor e-mail/role, and nothing wrote to it | FR8 history neither complete nor trustworthy | Trigger `audit_curriculum_change()` on 7 tables (actor from `app.actor_*`, source api/db, summary, skip no-op updates); `forbid_audit_mutation()` blocks UPDATE/DELETE/TRUNCATE; FK to users dropped | Edit via API → row with e-mail; edit in DBeaver → row with source `db`; UPDATE on log → error |
| D5 | Medium | `users.role` free text, no CHECK (issue #52 DoD); no `staff` role | Typos create silent roles; staff could not exist | CHECK on 4 roles, unique `lower(email)`, `last_login_at` | Migration |
| D6 | Medium | No `version` columns | Two coordinators overwrite each other silently | `version` on courses, curriculum_courses, categories; API returns 409 `version_conflict` | Stale save in UI → 409 message |
| D7 | Medium | Timestamps `TIMESTAMP` without time zone (`changed_at`, `created_at`) | History shown 7 hours off in Thailand (found during V4 testing) | Converted to `TIMESTAMPTZ` (`AT TIME ZONE 'UTC'`) in the migration | History times match local time |
| D8 | Low | Missing indexes on FK columns used by the new queries | Slower joins as data grows | Indexes on curriculum/category/course/advisor columns | `EXPLAIN` on local data |

## 4. Frontend

| # | Sev. | Finding | Why it matters | Change | Verified by |
|---|---|---|---|---|---|
| F1 | High | `graduation-status.html:130` used `mockStudents`; `graduation-requirements.html` called a non-existent route | TC1/TC2 untestable | Both pages call the real API and share `gradAudit.js` | Browser, all 9 students |
| F2 | High | `graduation-status.html:186` built HTML from data with `innerHTML` | Stored XSS once real names arrive from the registrar | All API data rendered via `textContent` (`ui.js` `h()`); FAQ links restricted to site pages | Code search: no `innerHTML` with API data |
| F3 | High | Site served over HTTP (S3 website endpoint) | Cognito PKCE (`crypto.subtle`) fails on HTTP; tokens in clear text | Deploy via S3 REST endpoint over HTTPS (ADR-1); `auth.js` refuses to start sign-in outside a secure context | Guide §2, §10 |
| F4 | High | `auth.js:18-21` derived a single role by substring (`includes('student')`) of `custom:role` or the first group; no `staff` | Wrong role for multi-group users; "not-student" counts as student | Exact group names, all groups kept (`getRoles()` returns a set), `staff` added, expired tokens cleared, UTF-8 claim decoding | `auth.test.ts` (backend side); dev sign-in with multi-group coordinator |
| F5 | High | `auth-config.js` placeholders and a hard-coded `API_BASE` in pages | Every deploy needed edits in several files | One `config.js`; localhost automatically uses the local API and dev sign-in | Local + guide §10 |
| F6 | High | Q&A (FR2) page removed since V1 | Requirement missing | `qa.html`: FAQ search, related courses, question form | Browser |
| F7 | Medium | Elective table read wrong field names (`courses.html:359` `el.elective_group`) | Group column always "-" | Uses `/electives` `group` and `course` fields | Browser: 54 rows with group names |
| F8 | Medium | Plan options in `curriculum-edit.html` hard-coded (default `ทั่วไป`) and did not match DB plans | Edits went to a plan that does not exist | Plans come from `/curricula`; all 3 curricula selectable; add/edit/delete with version and 409 handling; history panel | Browser: edit, conflict, delete |
| F9 | Medium | Header and sidebar copied in 7 pages, already diverging; hamburger was an `<i>` | Inconsistent menus; not keyboard accessible | `layout.js` renders header, sidebar (button, focus handling, Escape) and footer; menu by role | Browser at 375 px and desktop |
| F10 | Medium | No timeout, retry or offline behaviour | One slow call hangs the page; outage = blank page | `api.js`: timeout, retry with backoff for GET, last-good copy for public data with a stale banner, Thai messages per status | DB stopped → banner |
| F11 | Medium | Course rows clickable with the mouse only | Keyboard users cannot open details | Code cell is a `<button>`; modal with focus trap | Keyboard test |
| F12 | Low | Per-page `<style>` blocks, Bootstrap-like colours, 11 breakpoints, letter-spacing on Thai text | Visual inconsistency; Thai diacritics split | One `style.css`: original palette as tokens, Prompt + Sarabun, rem scale, 3 breakpoints, no letter-spacing on Thai | Visual check |
| F13 | Low | Minified one-line HTML, broken Google Fonts URL | Hard to review | Re-formatted pages | — |
| F14 | Low | Native `replaceChildren(null)` printed "null" in the course dialog (found during V4 testing) | Visible glitch | Optional parts filtered before insertion | Browser |

## 5. Repository and build

| # | Sev. | Finding | Change |
|---|---|---|---|
| R1 | High | `lambda.zip` 11 MB contained `typescript` and `tsc.exe` | `npm run package`: compiled `dist/` + production dependencies only → **0.9 MB** (baseline for V6) |
| R2 | Medium | Local `main` is 9 commits behind `origin/main` (V3 PRs #63–#66) | Rebase/branch from `origin/main` before opening V4 PRs (below) |
| R3 | Medium | No local environment; every test used AWS credit | `docker-compose.yml`, `db/local/apply-all.sh`, `backend/dev/server.ts` |
| R4 | Low | `install.cmd` (Claude Code installer) in the working tree | Added to `.gitignore`; never commit it |

## 6. Verification summary

- `npm run typecheck` — clean. `npm test` — 23/23 pass.
- Local end-to-end (Docker + dev server), all roles: import applied / partial / failed / duplicate; every expected verdict of the 9 synthetic students; advisor scope and 403; unknown student 404; Q&A search and submit; requirements endpoint; curriculum edit, 409 conflict, delete, history with API and DB sources; DB stopped → 503 and stale banner.
- Every page loads without JavaScript errors and without horizontal scrolling at 375 px.
- Not yet verified on AWS: Cognito Hosted UI, JWT authorizer, Lambda-in-VPC networking, alarms. These are #67/#88/#89/#90 and are checked with `document/deploy/deploy-learner-lab.md` §11.

## 7. Suggested branches and commits

Work is uncommitted on `docs/xlsx-v3`. Suggested split (each a PR into `main`, after updating local `main` from `origin/main`):

| Branch | Contents | Issues |
|---|---|---|
| `feature/v4-database` | `db/migration_v4.sql`, `seed_v4_*.sql`, `seed_curricula.sql`, `import_workbook_edit.py`, `db/sample-registrar/`, `db/local/`, `docker-compose.yml` | #73 … #77 |
| `feature/v4-backend` | `backend/` (delete old root `.ts/.js`, move cert, `src/`, `test/`, `dev/`, `scripts/`, package files) | #78 … #87, #102 |
| `feature/v4-frontend` | `frontend/` | #91 … #101 |
| `docs/v4` | `document/context/context.md`, `document/v4/`, `document/er/`, `document/deploy/`, `document/plan/`, `document/v5`–`v7`, README, `.gitignore` | #71, #72, #107 … #109 |

Do not commit: `install.cmd`, `backend/lambda.zip`, `backend/dist/`, `db/__pycache__/`.
