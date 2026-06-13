-- migration:    0001_init.rollback
-- description:  Rollback for 0001_init — drops all clinical service tables
-- author:       healthos-engineering
-- date:         2026-06-13
-- depends_on:   0001_init
-- reversible:   destructive — all data will be lost
-- lock_risk:    low
-- rows_affected: all rows in affected tables
-- reason:       Undo the initial clinical schema bootstrap

BEGIN;

DROP INDEX IF EXISTS idx_icd10_codes_description_trgm;
DROP INDEX IF EXISTS idx_icd10_codes_code;
DROP TABLE IF EXISTS icd10_codes;

DROP INDEX IF EXISTS idx_prescription_items_prescription_id;
DROP TABLE IF EXISTS prescription_items;

DROP INDEX IF EXISTS idx_prescriptions_tenant_status;
DROP INDEX IF EXISTS idx_prescriptions_tenant_patient;
DROP INDEX IF EXISTS idx_prescriptions_encounter_id;
DROP TABLE IF EXISTS prescriptions;

DROP INDEX IF EXISTS idx_diagnoses_tenant_icd10;
DROP INDEX IF EXISTS idx_diagnoses_encounter_id;
DROP TABLE IF EXISTS diagnoses;

DROP INDEX IF EXISTS idx_encounters_tenant_created_at;
DROP INDEX IF EXISTS idx_encounters_tenant_status;
DROP INDEX IF EXISTS idx_encounters_tenant_provider;
DROP INDEX IF EXISTS idx_encounters_tenant_patient;
DROP TABLE IF EXISTS encounters;

COMMIT;
