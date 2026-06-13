-- migration:    0001_init.rollback
-- description:  Rollback for 0001_init — drops all laboratory tables
-- author:       HealthOS Engineering
-- date:         2026-06-13
-- depends_on:   0001_init
-- reversible:   destructive — all laboratory data will be lost
-- lock_risk:    low (DROP TABLE acquires AccessExclusiveLock briefly)
-- rows_affected: all rows in dropped tables
-- reason:       Full rollback of the initial laboratory schema

BEGIN;

DROP INDEX IF EXISTS idx_lab_results_tenant_released;
DROP INDEX IF EXISTS idx_lab_results_tenant_test;
DROP INDEX IF EXISTS idx_lab_results_order_id;
DROP TABLE IF EXISTS lab_results;

DROP INDEX IF EXISTS idx_lab_order_tests_order_id;
DROP TABLE IF EXISTS lab_order_tests;

DROP INDEX IF EXISTS idx_lab_orders_tenant_created;
DROP INDEX IF EXISTS idx_lab_orders_tenant_status;
DROP INDEX IF EXISTS idx_lab_orders_tenant_patient;
DROP TABLE IF EXISTS lab_orders;

DROP INDEX IF EXISTS idx_lab_tests_tenant_category;
DROP INDEX IF EXISTS uidx_lab_tests_code;
DROP TABLE IF EXISTS lab_tests;

COMMIT;
