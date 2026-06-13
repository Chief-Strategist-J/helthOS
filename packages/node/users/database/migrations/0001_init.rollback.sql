-- migration:    0001_init (ROLLBACK)
-- description:  Drops all tables created in migration 0001_init
-- author:       healthos-platform
-- date:         2026-06-13
-- depends_on:   0001_init (must be applied before this rollback)
-- reversible:   yes
-- lock_risk:    low (drop tables — destructive but no lock contention on empty tables)
-- rows_affected: 0 (assuming rollback is run immediately after migration in dev/test)
-- reason:       Provide clean rollback path for 0001_init

BEGIN;

DROP TABLE IF EXISTS invitations;
DROP TABLE IF EXISTS departments;
DROP TABLE IF EXISTS users;

COMMIT;
