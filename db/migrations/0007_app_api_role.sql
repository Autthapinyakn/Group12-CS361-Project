-- V7: least-privilege database role for the api Lambda (ADR-V7-3).
-- Learner Lab cannot narrow IAM (LabRole only), so the database is where privileges are limited:
--   * app_api reads and writes application data, but cannot change the schema (no CREATE, ALTER,
--     DROP), cannot touch the migration history, and can only append to the audit log.
--   * the master user is used only by the db-admin Lambda (migrations) and for break-glass work.
-- The role is created without a password; `db-admin set-app-password` sets LOGIN + the password
-- from its own Secrets Manager secret on every deploy, so the password never appears in SQL files.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_api') THEN
    CREATE ROLE app_api NOLOGIN;
  END IF;
  EXECUTE format('GRANT CONNECT ON DATABASE %I TO app_api', current_database());
END $$;

GRANT USAGE ON SCHEMA public TO app_api;
REVOKE CREATE ON SCHEMA public FROM app_api;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_api;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO app_api;

-- Audit log: append-only for the application (triggers already block UPDATE/DELETE for everyone).
REVOKE UPDATE, DELETE, TRUNCATE ON curriculum_edit_log FROM app_api;
-- Migration history belongs to the migrator.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON schema_migrations FROM app_api;

-- Tables created by later migrations (run by the master user) get the same data privileges.
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO app_api;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO app_api;
