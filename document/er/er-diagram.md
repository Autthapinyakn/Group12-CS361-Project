# ER diagram V1–V7

Source: [`er-diagram-v1-v7.mmd`](er-diagram-v1-v7.mmd) (Mermaid `erDiagram`; renders on GitHub and in the Mermaid Live Editor). Each column's comment names the version that introduced or changed it.

| Version | Database change | Implemented in |
|---|---|---|
| V1 | No database (static pages) | — |
| V2 | Curriculum data: `curricula`, `courses`, `course_prerequisites`, `curriculum_courses`, `curriculum_elective_courses` | `db/schema_v3.sql`, `db/seed_curricula.sql` |
| V3 | `users`, `curriculum_edit_log`, first `students` (keyed by `user_id`) | `db/schema_v3.sql` |
| V4 | Registrar data, graduation rules, Q&A, audit triggers, optimistic locking | `db/migration_v4.sql`, `db/seed_v4_*.sql` |
| V5 | `schema_migrations` (migration history of the `db-admin` Lambda) | design: `document/v5/architecture-v5.md` |
| V6 | `graduation_results` (precomputed verdicts), `curricula.requirements_version`, async batch statuses | design: `document/v6/architecture-v6.md` |
| V7 | `usage_events` (FR9), question categories and FAQ promotion | design: `document/v7/architecture-v7.md` |

## Entities

**Curriculum (V2).** `curricula` is one programme version (`applied-cs`, `cis-cs` 2566; `cnc` 2568). `courses` is the shared catalogue. `curriculum_courses` places a course in a study plan at year/semester; rows with the same `choice_slot` in one term are alternatives (choose one). `course_prerequisites` stores alternatives with the same `choice_group` (OR) and combines groups with AND; `requirement_type` is *taken*, *concurrent_ok* or *passed* (with `min_grade`). `curriculum_elective_courses` lists minor and elective groups.

**Users and audit (V3 → V4).** `users` records people who signed in (Cognito `sub`, e-mail, role). Authorization does not depend on this table: roles come from Cognito groups in the token. `curriculum_edit_log` is written only by triggers on seven curriculum/requirement tables, stores old and new rows, actor e-mail and role (set by the API inside the transaction) and `source` (`api`, or `db` for direct edits). Triggers forbid UPDATE, DELETE and TRUNCATE on it, so the log is append-only.

**Registrar data (V4).** Each upload is a `registrar_import_batches` row (SHA-256 for idempotency, as-of term, status, row errors). `students` holds the latest registrar snapshot per student, keyed by `student_code` so data can exist before the student ever signs in; it carries e-mail and advisor e-mail (identity and scope), academic and financial status, GPAX and the number of regular semesters. `student_course_records` holds every course attempt; the key includes year and semester, so retakes are separate rows. `course_code` is intentionally not a foreign key: the registrar may send codes the catalogue does not have.

**Graduation rules (V4).** `grad_requirement_categories` is a tree per curriculum (`1`, `1.1`, … `2.1.3.2`, `4.4`) with `min_credits`, an optional `plan` (category applies only to that study plan), `is_optional` (minors), `is_catch_all` (free electives) and a `rule` JSONB for minimum-grade and minimum-average checks. `grad_requirement_courses` maps courses to categories; **one course can be in several categories**, which is why category 2.1 requires 48 credits while its sub-categories add up to 54.

**Q&A (V4 → V7).** `faq_entries` are curated answers with keyword arrays and a link to the page with details. `questions` stores questions nobody could answer yet; V7 adds the answering workflow, categories and promotion to FAQ.

**Later versions.** `schema_migrations` (V5) records applied migration files with checksums. `graduation_results` (V6) caches the audit output per student and is valid while its `batch_id` and `requirements_version` match. `usage_events` (V7) records anonymous usage (event type, role, normalised query, outcome) for FR9 statistics, without e-mails.

## Key decisions reflected in the model

- Registrar snapshot per student, replaced as a whole on import → a graduation check never mixes two exports.
- E-mail as the link between Cognito and registrar data (ADR-9) → no mapping table to maintain.
- Rules as data, not code → a coordinator-level change of the curriculum does not need a deployment; the engine only knows rule *types*.
- Audit by triggers → history cannot be bypassed by a new endpoint or a DBeaver session.
