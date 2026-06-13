-- migration:    0001_init
-- description:  Initial schema for billing service — invoice_sequences, invoices, invoice_items, payments, refunds
-- author:       HealthOS Platform Team
-- date:         2026-06-13
-- depends_on:   none
-- reversible:   yes
-- lock_risk:    low (new tables, no existing data)
-- rows_affected: 0
-- reason:       Bootstrap billing service data model; financial records are immutable once posted

BEGIN;

-- ---------------------------------------------------------------------------
-- invoice_sequences
-- Tracks per-tenant invoice number sequences to generate INV-YYYYMMDD-NNNN
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS invoice_sequences (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id  UUID        UNIQUE NOT NULL,
  last_sequence INTEGER  NOT NULL DEFAULT 0,
  prefix     VARCHAR(20) NOT NULL DEFAULT 'INV',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- invoices
-- Core invoice records. Financial records are immutable once posted.
-- Soft delete (voided_at) only applies to draft invoices.
-- balance_amount is a generated column to prevent drift.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS invoices (
  id               UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id        UUID           NOT NULL,
  patient_id       UUID           NOT NULL,
  encounter_id     UUID,
  invoice_number   VARCHAR(50)    NOT NULL,
  status           VARCHAR(50)    NOT NULL DEFAULT 'draft',
  subtotal         NUMERIC(12,2)  NOT NULL DEFAULT 0,
  tax_amount       NUMERIC(12,2)  NOT NULL DEFAULT 0,
  discount_amount  NUMERIC(12,2)  NOT NULL DEFAULT 0,
  total_amount     NUMERIC(12,2)  NOT NULL DEFAULT 0,
  paid_amount      NUMERIC(12,2)  NOT NULL DEFAULT 0,
  balance_amount   NUMERIC(12,2)  GENERATED ALWAYS AS (total_amount - paid_amount) STORED,
  currency         VARCHAR(3)     NOT NULL DEFAULT 'USD',
  notes            TEXT,
  posted_at        TIMESTAMPTZ,
  voided_at        TIMESTAMPTZ,
  created_by       UUID,
  created_at       TIMESTAMPTZ    NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ    NOT NULL DEFAULT now(),
  CONSTRAINT invoices_tenant_invoice_number_unique UNIQUE (tenant_id, invoice_number)
);

CREATE INDEX IF NOT EXISTS idx_invoices_tenant_patient
  ON invoices (tenant_id, patient_id);

CREATE INDEX IF NOT EXISTS idx_invoices_tenant_status
  ON invoices (tenant_id, status);

CREATE INDEX IF NOT EXISTS idx_invoices_tenant_created_at
  ON invoices (tenant_id, created_at DESC);

-- ---------------------------------------------------------------------------
-- invoice_items
-- Line items attached to an invoice.
-- Immutable once the parent invoice is posted.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS invoice_items (
  id               UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id       UUID           NOT NULL,
  description      TEXT           NOT NULL,
  service_code     VARCHAR(50),
  category         VARCHAR(50),
  quantity         NUMERIC(10,3)  NOT NULL DEFAULT 1,
  unit_price       NUMERIC(12,2)  NOT NULL,
  tax_rate         NUMERIC(5,2)            DEFAULT 0,
  tax_amount       NUMERIC(12,2)  NOT NULL DEFAULT 0,
  discount_amount  NUMERIC(12,2)           DEFAULT 0,
  line_total       NUMERIC(12,2)  NOT NULL,
  created_at       TIMESTAMPTZ    NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ    NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_invoice_items_invoice_id
  ON invoice_items (invoice_id);

-- ---------------------------------------------------------------------------
-- payments
-- Payment records against invoices. Immutable once created.
-- Reversal is recorded via reversed_at (soft approach, no row deletion).
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS payments (
  id                       UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id                UUID           NOT NULL,
  invoice_id               UUID           NOT NULL,
  patient_id               UUID           NOT NULL,
  amount                   NUMERIC(12,2)  NOT NULL,
  method                   VARCHAR(50)    NOT NULL,
  reference                VARCHAR(100),
  notes                    TEXT,
  received_by              UUID,
  reversed_at              TIMESTAMPTZ,
  reversal_reason          TEXT,
  reversal_authorized_by   UUID,
  created_at               TIMESTAMPTZ    NOT NULL DEFAULT now(),
  updated_at               TIMESTAMPTZ    NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_payments_tenant_invoice
  ON payments (tenant_id, invoice_id);

CREATE INDEX IF NOT EXISTS idx_payments_tenant_patient
  ON payments (tenant_id, patient_id);

CREATE INDEX IF NOT EXISTS idx_payments_tenant_created_at
  ON payments (tenant_id, created_at DESC);

-- ---------------------------------------------------------------------------
-- refunds
-- Refund records tied to a payment. Immutable once created.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS refunds (
  id            UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id     UUID           NOT NULL,
  payment_id    UUID           NOT NULL,
  amount        NUMERIC(12,2)  NOT NULL,
  reason        TEXT           NOT NULL,
  processed_by  UUID,
  created_at    TIMESTAMPTZ    NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ    NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_refunds_payment_id
  ON refunds (payment_id);

COMMIT;
