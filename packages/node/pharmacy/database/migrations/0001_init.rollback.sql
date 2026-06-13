-- migration: 0001_init.rollback
-- description: Rollback for 0001_init — drops all pharmacy tables
-- author: healthos-platform
-- date: 2026-06-13
-- depends_on: 0001_init
-- reversible: false
-- lock_risk: low (drops new tables only)
-- rows_affected: 0
-- reason: Revert initial pharmacy schema bootstrap

BEGIN;

DROP TABLE IF EXISTS dispense_items;
DROP TABLE IF EXISTS dispenses;
DROP TABLE IF EXISTS stock_batches;
DROP TABLE IF EXISTS stock_items;

COMMIT;
