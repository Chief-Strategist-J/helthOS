-- migration:    0001_init.rollback
-- description:  Rollback for 0001_init — drops all billing tables
-- author:       HealthOS Platform Team
-- date:         2026-06-13
-- depends_on:   0001_init
-- reversible:   yes
-- lock_risk:    low (drops tables, no FK constraints to other services)
-- rows_affected: all rows in dropped tables
-- reason:       Full rollback of initial billing schema

BEGIN;

DROP TABLE IF EXISTS refunds;
DROP TABLE IF EXISTS payments;
DROP TABLE IF EXISTS invoice_items;
DROP TABLE IF EXISTS invoices;
DROP TABLE IF EXISTS invoice_sequences;

COMMIT;
