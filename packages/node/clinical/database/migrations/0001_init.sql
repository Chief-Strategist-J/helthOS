-- migration:    0001_init
-- description:  Initial schema for clinical service — encounters, diagnoses, prescriptions, icd10_codes
-- author:       healthos-engineering
-- date:         2026-06-13
-- depends_on:   none
-- reversible:   yes (see 0001_init.rollback.sql)
-- lock_risk:    low (new tables only)
-- rows_affected: 0
-- reason:       Bootstrap clinical domain tables for the HealthOS clinical service

BEGIN;

-- ── Extensions ───────────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- ── encounters ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS encounters (
    id                UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id         UUID        NOT NULL,
    patient_id        UUID        NOT NULL,
    provider_id       UUID        NOT NULL,
    appointment_id    UUID,
    department_id     UUID        NOT NULL,
    encounter_type    VARCHAR(50) NOT NULL DEFAULT 'outpatient',
    status            VARCHAR(50) NOT NULL DEFAULT 'draft',
    chief_complaint   TEXT,
    vitals            JSONB       NOT NULL DEFAULT '{}',
    examination_notes TEXT,
    treatment_plan    TEXT,
    follow_up_date    DATE,
    finalized_at      TIMESTAMPTZ,
    finalized_by      UUID,
    discharge_notes   TEXT,
    discharged_at     TIMESTAMPTZ,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_encounters_tenant_patient
    ON encounters (tenant_id, patient_id);

CREATE INDEX IF NOT EXISTS idx_encounters_tenant_provider
    ON encounters (tenant_id, provider_id);

CREATE INDEX IF NOT EXISTS idx_encounters_tenant_status
    ON encounters (tenant_id, status);

CREATE INDEX IF NOT EXISTS idx_encounters_tenant_created_at
    ON encounters (tenant_id, created_at DESC);

-- ── diagnoses ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS diagnoses (
    id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    encounter_id   UUID        NOT NULL,
    tenant_id      UUID        NOT NULL,
    icd10_code     VARCHAR(20),
    description    TEXT        NOT NULL,
    diagnosis_type VARCHAR(20) NOT NULL DEFAULT 'primary',
    notes          TEXT,
    created_by     UUID,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_diagnoses_encounter_id
    ON diagnoses (encounter_id);

CREATE INDEX IF NOT EXISTS idx_diagnoses_tenant_icd10
    ON diagnoses (tenant_id, icd10_code);

-- ── prescriptions ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS prescriptions (
    id                   UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    encounter_id         UUID        NOT NULL,
    patient_id           UUID        NOT NULL,
    tenant_id            UUID        NOT NULL,
    prescribed_by        UUID        NOT NULL,
    status               VARCHAR(50) NOT NULL DEFAULT 'draft',
    notes                TEXT,
    sent_to_pharmacy_at  TIMESTAMPTZ,
    created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_prescriptions_encounter_id
    ON prescriptions (encounter_id);

CREATE INDEX IF NOT EXISTS idx_prescriptions_tenant_patient
    ON prescriptions (tenant_id, patient_id);

CREATE INDEX IF NOT EXISTS idx_prescriptions_tenant_status
    ON prescriptions (tenant_id, status);

-- ── prescription_items ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS prescription_items (
    id                   UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    prescription_id      UUID         NOT NULL,
    drug_name            VARCHAR(255) NOT NULL,
    generic_name         VARCHAR(255),
    dosage               VARCHAR(100),
    frequency            VARCHAR(100),
    duration             VARCHAR(100),
    route                VARCHAR(50),
    instructions         TEXT,
    refill_count         INTEGER      NOT NULL DEFAULT 0,
    substitution_allowed BOOLEAN      NOT NULL DEFAULT true,
    created_at           TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at           TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_prescription_items_prescription_id
    ON prescription_items (prescription_id);

-- ── icd10_codes ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS icd10_codes (
    id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    code        VARCHAR(20) UNIQUE NOT NULL,
    description TEXT        NOT NULL,
    category    VARCHAR(100),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_icd10_codes_code
    ON icd10_codes (code);

CREATE INDEX IF NOT EXISTS idx_icd10_codes_description_trgm
    ON icd10_codes USING GIN (description gin_trgm_ops);

COMMIT;
