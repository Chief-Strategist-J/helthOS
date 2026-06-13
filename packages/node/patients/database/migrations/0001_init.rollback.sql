-- migration:    0001_init (ROLLBACK)
-- description:  Drop patients and mrn_sequences tables and remove extensions
-- author:       healthos-engineering
-- date:         2026-06-13
-- depends_on:   0001_init
-- reversible:   yes
-- lock_risk:    high (DROP TABLE is destructive — verify no data exists before running)
-- rows_affected: all rows in patients and mrn_sequences
-- reason:       Rollback for 0001_init migration

BEGIN;

DROP TABLE IF EXISTS mrn_sequences;
DROP TABLE IF EXISTS patients;

-- Extensions are shared and may be used by other schemas; drop only if safe to do so.
-- DROP EXTENSION IF EXISTS pg_trgm;
-- DROP EXTENSION IF EXISTS "uuid-ossp";

COMMIT;
