-- V7 / FR9: usage statistics for coordinators and staff.
-- Privacy by design: an event records what kind of action happened, never who did it. There is
-- no email, student code or IP address; search text is normalised and student-code-like numbers
-- are removed before insert (backend/src/providers/usageProvider.ts). Rows older than the
-- retention period are deleted by the weekly db-admin purge (EventBridge rule).
CREATE TABLE IF NOT EXISTS usage_events (
  id BIGSERIAL PRIMARY KEY,
  event_type VARCHAR(30) NOT NULL
    CHECK (event_type IN ('catalog_view', 'requirements_view', 'qa_search', 'question_submitted', 'graduation_check')),
  role VARCHAR(20) NOT NULL DEFAULT 'guest'
    CHECK (role IN ('guest', 'student', 'instructor', 'staff', 'coordinator')),
  curriculum_code VARCHAR(30),
  query_norm VARCHAR(100),
  outcome VARCHAR(30),
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS usage_events_time_idx ON usage_events (occurred_at);
CREATE INDEX IF NOT EXISTS usage_events_type_time_idx ON usage_events (event_type, occurred_at);
