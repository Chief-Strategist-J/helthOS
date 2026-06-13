-- migration: 0001_init
-- description: Initial schema — stock_items, stock_batches, dispenses, dispense_items
-- author: healthos-platform
-- date: 2026-06-13
-- depends_on: none
-- reversible: true
-- lock_risk: low (new tables, no existing data)
-- rows_affected: 0
-- reason: Bootstrap pharmacy service database schema for stock management and dispensing

BEGIN;

-- -----------------------------------------------------------------------
-- stock_items
-- -----------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS stock_items (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id     UUID NOT NULL,
  name          VARCHAR(255) NOT NULL,
  generic_name  VARCHAR(255),
  sku           VARCHAR(100),
  category      VARCHAR(50) NOT NULL,
  unit          VARCHAR(50) NOT NULL DEFAULT 'tablet',
  stock_on_hand NUMERIC(10, 3) NOT NULL DEFAULT 0,
  reorder_level NUMERIC(10, 3) NOT NULL DEFAULT 0,
  location      VARCHAR(100),
  description   TEXT,
  status        VARCHAR(50) DEFAULT 'active',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at    TIMESTAMPTZ,
  CONSTRAINT stock_items_tenant_sku_unique UNIQUE (tenant_id, sku)
);

CREATE INDEX IF NOT EXISTS idx_stock_items_tenant_category
  ON stock_items (tenant_id, category);

CREATE INDEX IF NOT EXISTS idx_stock_items_tenant_status
  ON stock_items (tenant_id, status);

CREATE INDEX IF NOT EXISTS idx_stock_items_tenant_stock_reorder
  ON stock_items (tenant_id, stock_on_hand, reorder_level);

-- -----------------------------------------------------------------------
-- stock_batches
-- -----------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS stock_batches (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  stock_item_id UUID NOT NULL,
  tenant_id     UUID NOT NULL,
  batch_number  VARCHAR(100),
  expiry_date   DATE,
  quantity      NUMERIC(10, 3) NOT NULL DEFAULT 0,
  unit_cost     NUMERIC(12, 2),
  supplier_id   UUID,
  received_at   TIMESTAMPTZ DEFAULT now(),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_stock_batches_stock_item_id
  ON stock_batches (stock_item_id);

CREATE INDEX IF NOT EXISTS idx_stock_batches_tenant_expiry
  ON stock_batches (tenant_id, expiry_date);

-- -----------------------------------------------------------------------
-- dispenses
-- -----------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS dispenses (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       UUID NOT NULL,
  prescription_id UUID NOT NULL,
  patient_id      UUID NOT NULL,
  dispensed_by    UUID,
  status          VARCHAR(50) NOT NULL DEFAULT 'full',
  notes           TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_dispenses_tenant_prescription
  ON dispenses (tenant_id, prescription_id);

CREATE INDEX IF NOT EXISTS idx_dispenses_tenant_patient
  ON dispenses (tenant_id, patient_id);

-- -----------------------------------------------------------------------
-- dispense_items
-- -----------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS dispense_items (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dispense_id          UUID NOT NULL,
  prescription_item_id UUID,
  drug_name            VARCHAR(255) NOT NULL,
  quantity_dispensed   NUMERIC(10, 3) NOT NULL,
  batch_id             UUID,
  batch_number         VARCHAR(100),
  expiry_date          DATE,
  notes                TEXT,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_dispense_items_dispense_id
  ON dispense_items (dispense_id);

COMMIT;
