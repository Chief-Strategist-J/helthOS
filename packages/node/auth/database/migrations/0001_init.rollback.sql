-- rollback for 0001
-- description:  drops sessions and password_resets tables created in 0001_init.sql
-- author:       system
-- date:         2026-06-13

BEGIN;

DROP TABLE IF EXISTS password_resets;
DROP TABLE IF EXISTS sessions;

COMMIT;
