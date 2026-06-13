-- migration: 0001_init
-- description: Create audit_logs and daily_summaries tables for the reports service
-- author: HealthOS Engineering
-- date: 2026-06-13
-- depends_on: none
-- reversible: yes
-- lock_risk: low (new tables, no existing data affected)
-- rows_affected: 0
-- reason: Initial schema for reports service — audit event ingestion and daily summary denormalization

BEGIN;

-- ============================================================
-- audit_logs
-- Append-only table receiving events from all services.
-- No updated_at column by design (append-only pattern).
-- ============================================================
CREATE TABLE IF NOT EXISTS audit_logs (
  id          UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   UUID,
  actor_id    UUID,
  actor_email VARCHAR(255),
  actor_role  VARCHAR(50),
  action      VARCHAR(100) NOT NULL,
  entity      VARCHAR(100) NOT NULL,
  entity_id   UUID,
  before_value JSONB,
  after_value  JSONB,
  ip_address   INET,
  user_agent   TEXT,
  metadata     JSONB,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- Composite index for tenant-scoped time-range queries
CREATE INDEX IF NOT EXISTS idx_audit_logs_tenant_created
  ON audit_logs (tenant_id, created_at DESC);

-- Index for filtering by actor within a tenant
CREATE INDEX IF NOT EXISTS idx_audit_logs_tenant_actor
  ON audit_logs (tenant_id, actor_id);

-- Index for entity-level queries (e.g. "all events for patient X")
CREATE INDEX IF NOT EXISTS idx_audit_logs_tenant_entity
  ON audit_logs (tenant_id, entity, entity_id);

-- Index for action-type filtering within a tenant
CREATE INDEX IF NOT EXISTS idx_audit_logs_tenant_action
  ON audit_logs (tenant_id, action);

-- ============================================================
-- daily_summaries
-- Denormalized daily rollup populated by the reports service.
-- Stage 2 note: replace manual population with event-sourcing
-- (consume domain events from a message broker).
-- ============================================================
CREATE TABLE IF NOT EXISTS daily_summaries (
  id                   UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id            UUID           NOT NULL,
  summary_date         DATE           NOT NULL,
  patients_registered  INTEGER        NOT NULL DEFAULT 0,
  appointments_total   INTEGER        NOT NULL DEFAULT 0,
  encounters_total     INTEGER        NOT NULL DEFAULT 0,
  invoices_posted      INTEGER        NOT NULL DEFAULT 0,
  revenue_total        NUMERIC(12, 2) NOT NULL DEFAULT 0,
  payments_received    NUMERIC(12, 2) NOT NULL DEFAULT 0,
  created_at           TIMESTAMPTZ    NOT NULL DEFAULT now(),
  updated_at           TIMESTAMPTZ    NOT NULL DEFAULT now(),

  CONSTRAINT uq_daily_summaries_tenant_date UNIQUE (tenant_id, summary_date)
);

-- Index for tenant-scoped date-range queries
CREATE INDEX IF NOT EXISTS idx_daily_summaries_tenant_date
  ON daily_summaries (tenant_id, summary_date DESC);

COMMIT;
