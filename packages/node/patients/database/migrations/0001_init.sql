-- migration:    0001_init
-- description:  Create patients and mrn_sequences tables with pg_trgm support for fuzzy duplicate detection
-- author:       healthos-engineering
-- date:         2026-06-13
-- depends_on:   none
-- reversible:   yes
-- lock_risk:    low (new tables, no existing data affected)
-- rows_affected: 0
-- reason:       Initial schema for the patients service — patient master records and MRN sequencing

BEGIN;

-- ─── Extensions ────────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─── patients ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS patients (
  id               UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id        UUID         NOT NULL,
  mrn              VARCHAR(50)  NOT NULL,
  first_name       VARCHAR(100) NOT NULL,
  last_name        VARCHAR(100) NOT NULL,
  middle_name      VARCHAR(100),
  date_of_birth    DATE,
  gender           VARCHAR(20),
  blood_type       VARCHAR(10),
  phone            VARCHAR(50),
  email            VARCHAR(255),
  address          JSONB,
  emergency_contact JSONB,
  insurance        JSONB,
  allergies        JSONB        NOT NULL DEFAULT '[]',
  status           VARCHAR(50)  NOT NULL DEFAULT 'active',
  notes            TEXT,
  created_by       UUID,
  created_at       TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ  NOT NULL DEFAULT now(),
  deleted_at       TIMESTAMPTZ,

  CONSTRAINT uq_patients_tenant_mrn UNIQUE (tenant_id, mrn)
);

-- Tenant scope index — used by every query
CREATE INDEX IF NOT EXISTS idx_patients_tenant_id
  ON patients (tenant_id);

-- Phone lookup within a tenant
CREATE INDEX IF NOT EXISTS idx_patients_tenant_phone
  ON patients (tenant_id, phone);

-- Email lookup within a tenant
CREATE INDEX IF NOT EXISTS idx_patients_tenant_email
  ON patients (tenant_id, email);

-- Fuzzy first-name search via pg_trgm
CREATE INDEX IF NOT EXISTS idx_patients_first_name_trgm
  ON patients USING GIN (first_name gin_trgm_ops);

-- Fuzzy last-name search via pg_trgm
CREATE INDEX IF NOT EXISTS idx_patients_last_name_trgm
  ON patients USING GIN (last_name gin_trgm_ops);

-- ─── mrn_sequences ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS mrn_sequences (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id     UUID        NOT NULL,
  prefix        VARCHAR(20) NOT NULL,
  last_sequence INTEGER     NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT uq_mrn_sequences_tenant UNIQUE (tenant_id)
);

COMMIT;
