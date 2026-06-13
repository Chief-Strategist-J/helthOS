-- migration:    0001_init.rollback
-- description:  Rollback for 0001_init — drops all tables created in the forward migration
-- author:       platform-team
-- date:         2026-06-13
-- depends_on:   0001_init
-- reversible:   N/A (this IS the rollback)
-- lock_risk:    high (DROP TABLE acquires AccessExclusiveLock)
-- rows_affected: all
-- reason:       Full teardown of the tenants service schema

BEGIN;

DROP TABLE IF EXISTS license_keys;
DROP TABLE IF EXISTS subscriptions;
DROP TABLE IF EXISTS branches;
DROP TABLE IF EXISTS tenants;

COMMIT;
