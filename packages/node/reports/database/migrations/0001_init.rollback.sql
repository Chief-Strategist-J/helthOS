-- migration: 0001_init.rollback
-- description: Rollback initial schema — drop audit_logs and daily_summaries tables
-- author: HealthOS Engineering
-- date: 2026-06-13
-- depends_on: 0001_init
-- reversible: yes
-- lock_risk: high (drops tables with potential data loss)
-- rows_affected: all existing rows in dropped tables
-- reason: Rollback of 0001_init in case of deployment failure

BEGIN;

DROP TABLE IF EXISTS daily_summaries;
DROP TABLE IF EXISTS audit_logs;

COMMIT;
