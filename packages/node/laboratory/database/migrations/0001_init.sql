-- migration:    0001_init
-- description:  Initial schema — lab_tests, lab_orders, lab_order_tests, lab_results
-- author:       HealthOS Engineering
-- date:         2026-06-13
-- depends_on:   none
-- reversible:   yes (see 0001_init.rollback.sql)
-- lock_risk:    low (new tables, no existing data)
-- rows_affected: 0 (DDL only)
-- reason:       Bootstrap the laboratory service persistent store

BEGIN;

-- ─── lab_tests ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS lab_tests (
    id               UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id        UUID,
    name             VARCHAR(255) NOT NULL,
    code             VARCHAR(50)  NOT NULL,
    category         VARCHAR(100) NOT NULL,
    unit             VARCHAR(50)  NOT NULL,
    reference_range  TEXT         NOT NULL,
    turnaround_hours INTEGER      NOT NULL DEFAULT 24,
    price            NUMERIC(10, 2),
    is_active        BOOLEAN      NOT NULL DEFAULT true,
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uidx_lab_tests_code
    ON lab_tests (code);

CREATE INDEX IF NOT EXISTS idx_lab_tests_tenant_category
    ON lab_tests (tenant_id, category);

-- ─── lab_orders ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS lab_orders (
    id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id    UUID        NOT NULL,
    patient_id   UUID        NOT NULL,
    encounter_id UUID,
    requested_by UUID        NOT NULL,
    status       VARCHAR(50) NOT NULL DEFAULT 'pending',
    priority     VARCHAR(20) NOT NULL DEFAULT 'routine',
    notes        TEXT,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_lab_orders_tenant_patient
    ON lab_orders (tenant_id, patient_id);

CREATE INDEX IF NOT EXISTS idx_lab_orders_tenant_status
    ON lab_orders (tenant_id, status);

CREATE INDEX IF NOT EXISTS idx_lab_orders_tenant_created
    ON lab_orders (tenant_id, created_at DESC);

-- ─── lab_order_tests ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS lab_order_tests (
    id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    lab_order_id  UUID        NOT NULL,
    test_id       UUID        NOT NULL,
    status        VARCHAR(50) NOT NULL DEFAULT 'pending',
    priority      VARCHAR(20) NOT NULL DEFAULT 'routine',
    collected_at  TIMESTAMPTZ,
    processed_at  TIMESTAMPTZ,
    result_status VARCHAR(50) NOT NULL DEFAULT 'pending',
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_lab_order_tests_order_id
    ON lab_order_tests (lab_order_id);

-- ─── lab_results ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS lab_results (
    id                UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id         UUID        NOT NULL,
    lab_order_id      UUID        NOT NULL,
    lab_order_test_id UUID,
    test_id           UUID        NOT NULL,
    value             TEXT,
    unit              VARCHAR(50),
    reference_range   TEXT,
    flags             VARCHAR(20),
    notes             TEXT,
    entered_by        UUID,
    verified_by       UUID,
    released_by       UUID,
    verified_at       TIMESTAMPTZ,
    released_at       TIMESTAMPTZ,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_lab_results_order_id
    ON lab_results (lab_order_id);

CREATE INDEX IF NOT EXISTS idx_lab_results_tenant_test
    ON lab_results (tenant_id, test_id);

CREATE INDEX IF NOT EXISTS idx_lab_results_tenant_released
    ON lab_results (tenant_id, released_at);

COMMIT;
