-- migration:    0001
-- description:  Initial schema — inventory_items, inventory_batches, stock_movements, purchase_requests, purchase_request_items
-- author:       HealthOS Platform Team
-- date:         2026-06-13
-- depends_on:   none
-- reversible:   yes
-- lock_risk:    low (new tables only)
-- rows_affected: 0
-- reason:       Bootstrap the inventory service database schema for Stage 0 prototype.

BEGIN;

-- -------------------------------------------------------------------------
-- inventory_items
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS inventory_items (
  id            UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id     UUID          NOT NULL,
  name          VARCHAR(255)  NOT NULL,
  sku           VARCHAR(100),
  category      VARCHAR(50)   NOT NULL,
  unit          VARCHAR(50)   NOT NULL DEFAULT 'unit',
  stock_on_hand NUMERIC(10,3) NOT NULL DEFAULT 0,
  reorder_level NUMERIC(10,3) NOT NULL DEFAULT 0,
  location      VARCHAR(100),
  description   TEXT,
  status        VARCHAR(50)   NOT NULL DEFAULT 'active',
  created_at    TIMESTAMPTZ   NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ   NOT NULL DEFAULT now(),
  deleted_at    TIMESTAMPTZ,

  CONSTRAINT uq_inventory_items_tenant_sku UNIQUE (tenant_id, sku)
);

CREATE INDEX IF NOT EXISTS idx_inventory_items_tenant_category
  ON inventory_items (tenant_id, category);

CREATE INDEX IF NOT EXISTS idx_inventory_items_tenant_status
  ON inventory_items (tenant_id, status);

-- -------------------------------------------------------------------------
-- inventory_batches
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS inventory_batches (
  id            UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id       UUID          NOT NULL,
  tenant_id     UUID          NOT NULL,
  batch_number  VARCHAR(100),
  expiry_date   DATE,
  quantity      NUMERIC(10,3) NOT NULL DEFAULT 0,
  unit_cost     NUMERIC(12,2),
  received_at   TIMESTAMPTZ   NOT NULL DEFAULT now(),
  created_at    TIMESTAMPTZ   NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_inventory_batches_item_id
  ON inventory_batches (item_id);

CREATE INDEX IF NOT EXISTS idx_inventory_batches_tenant_expiry
  ON inventory_batches (tenant_id, expiry_date);

-- -------------------------------------------------------------------------
-- stock_movements  (IMMUTABLE — no updated_at column)
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS stock_movements (
  id                   UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id            UUID          NOT NULL,
  item_id              UUID          NOT NULL,
  quantity             NUMERIC(10,3) NOT NULL,
  movement_type        VARCHAR(50)   NOT NULL,
  reason               VARCHAR(255),
  source_location      VARCHAR(100),
  destination_location VARCHAR(100),
  reference_id         UUID,
  reference_type       VARCHAR(50),
  batch_id             UUID,
  performed_by         UUID,
  notes                TEXT,
  created_at           TIMESTAMPTZ   NOT NULL DEFAULT now()
  -- NOTE: No updated_at — this table is an immutable ledger.
);

CREATE INDEX IF NOT EXISTS idx_stock_movements_tenant_item
  ON stock_movements (tenant_id, item_id);

CREATE INDEX IF NOT EXISTS idx_stock_movements_tenant_type
  ON stock_movements (tenant_id, movement_type);

CREATE INDEX IF NOT EXISTS idx_stock_movements_tenant_created
  ON stock_movements (tenant_id, created_at DESC);

-- -------------------------------------------------------------------------
-- purchase_requests
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS purchase_requests (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id    UUID        NOT NULL,
  requested_by UUID,
  status       VARCHAR(50) NOT NULL DEFAULT 'draft',
  notes        TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_purchase_requests_tenant_status
  ON purchase_requests (tenant_id, status);

-- -------------------------------------------------------------------------
-- purchase_request_items
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS purchase_request_items (
  id                 UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id         UUID          NOT NULL,
  item_id            UUID          NOT NULL,
  quantity_requested NUMERIC(10,3) NOT NULL,
  notes              TEXT,
  created_at         TIMESTAMPTZ   NOT NULL DEFAULT now()
  -- NOTE: No cross-package FK constraints (governance rule).
);

CREATE INDEX IF NOT EXISTS idx_purchase_request_items_request_id
  ON purchase_request_items (request_id);

COMMIT;
