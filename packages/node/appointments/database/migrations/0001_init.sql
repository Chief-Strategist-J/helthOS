-- migration:    0001_init
-- description:  Initial schema for appointments service — appointments table with indexes
-- author:       healthos-engineering
-- date:         2026-06-13
-- depends_on:   none
-- reversible:   yes
-- lock_risk:    low (new table, no existing data)
-- rows_affected: 0
-- reason:       Bootstrap the appointments service with its core table

BEGIN;

CREATE TABLE IF NOT EXISTS appointments (
  id                   UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id            UUID         NOT NULL,
  branch_id            UUID,
  patient_id           UUID         NOT NULL,
  provider_id          UUID         NOT NULL,
  department_id        UUID,
  appointment_type     VARCHAR(50)  NOT NULL DEFAULT 'consultation',
  scheduled_at         TIMESTAMPTZ  NOT NULL,
  duration_minutes     INTEGER      NOT NULL DEFAULT 30,
  reason               TEXT,
  status               VARCHAR(50)  NOT NULL DEFAULT 'booked',
  notes                TEXT,
  cancelled_reason     TEXT,
  rescheduled_from_id  UUID,
  created_by           UUID,
  created_at           TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at           TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- Composite index for tenant + time-range queries (primary list/calendar queries)
CREATE INDEX IF NOT EXISTS idx_appointments_tenant_scheduled_at
  ON appointments (tenant_id, scheduled_at);

-- Composite index for provider schedule and conflict detection
CREATE INDEX IF NOT EXISTS idx_appointments_tenant_provider_scheduled_at
  ON appointments (tenant_id, provider_id, scheduled_at);

-- Composite index for patient appointment history
CREATE INDEX IF NOT EXISTS idx_appointments_tenant_patient
  ON appointments (tenant_id, patient_id);

-- Index for status-based filtering (e.g., today's booked/arrived)
CREATE INDEX IF NOT EXISTS idx_appointments_tenant_status
  ON appointments (tenant_id, status);

-- Composite index for department queue queries
CREATE INDEX IF NOT EXISTS idx_appointments_tenant_department_scheduled_at
  ON appointments (tenant_id, department_id, scheduled_at);

COMMIT;
