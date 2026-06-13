-- migration:    0001_init.rollback
-- description:  Rollback for 0001_init — drops the appointments table and all associated indexes
-- author:       healthos-engineering
-- date:         2026-06-13
-- depends_on:   0001_init
-- reversible:   yes
-- lock_risk:    high (drops table — DESTRUCTIVE, ensure no live traffic)
-- rows_affected: all
-- reason:       Undo bootstrap migration

BEGIN;

DROP INDEX IF EXISTS idx_appointments_tenant_department_scheduled_at;
DROP INDEX IF EXISTS idx_appointments_tenant_status;
DROP INDEX IF EXISTS idx_appointments_tenant_patient;
DROP INDEX IF EXISTS idx_appointments_tenant_provider_scheduled_at;
DROP INDEX IF EXISTS idx_appointments_tenant_scheduled_at;

DROP TABLE IF EXISTS appointments;

COMMIT;
