-- migration:    0001_init
-- description:  Initial schema for the tenants service — creates tenants, branches, subscriptions, and license_keys tables
-- author:       platform-team
-- date:         2026-06-13
-- depends_on:   none
-- reversible:   yes
-- lock_risk:    low  (new tables, no existing data)
-- rows_affected: 0
-- reason:       Bootstrap the tenants service database; all platform-level entities in one migration for Stage 0

BEGIN;

-- ── tenants ───────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS tenants (
    id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    name         VARCHAR(255) NOT NULL,
    code         VARCHAR(50)  NOT NULL,
    country      VARCHAR(100),
    status       VARCHAR(50)  NOT NULL DEFAULT 'trial',
    contact_email VARCHAR(255),
    contact_phone VARCHAR(50),
    logo_url     TEXT,
    address      JSONB,
    metadata     JSONB,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    deleted_at   TIMESTAMPTZ,

    CONSTRAINT tenants_code_unique UNIQUE (code),
    CONSTRAINT tenants_status_check CHECK (status IN ('active', 'inactive', 'suspended', 'trial', 'expired'))
);

CREATE INDEX IF NOT EXISTS idx_tenants_status      ON tenants (status)        WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_tenants_country     ON tenants (country)       WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_tenants_created_at  ON tenants (created_at DESC);

-- ── branches ─────────────────────────────────────────────────────────────────
-- tenant_id references tenants logically but without a FK constraint (AX-1 / no cross-package FK)
CREATE TABLE IF NOT EXISTS branches (
    id               UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id        UUID         NOT NULL,
    name             VARCHAR(255) NOT NULL,
    address          JSONB,
    phone            VARCHAR(50),
    email            VARCHAR(255),
    status           VARCHAR(50)  NOT NULL DEFAULT 'active',
    is_headquarters  BOOLEAN      NOT NULL DEFAULT false,
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ  NOT NULL DEFAULT now(),
    deleted_at       TIMESTAMPTZ,

    CONSTRAINT branches_status_check CHECK (status IN ('active', 'inactive'))
);

CREATE INDEX IF NOT EXISTS idx_branches_tenant_id  ON branches (tenant_id)   WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_branches_status     ON branches (status)      WHERE deleted_at IS NULL;

-- ── subscriptions ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS subscriptions (
    id                UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id         UUID        NOT NULL,
    plan              VARCHAR(50) NOT NULL,
    billing_cycle     VARCHAR(20) NOT NULL DEFAULT 'monthly',
    start_date        DATE        NOT NULL,
    end_date          DATE,
    status            VARCHAR(50) NOT NULL DEFAULT 'trial',
    auto_renew        BOOLEAN     NOT NULL DEFAULT true,
    grace_period_days INTEGER     NOT NULL DEFAULT 7,
    notes             TEXT,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT subscriptions_plan_check CHECK (plan IN ('trial', 'starter', 'professional', 'enterprise')),
    CONSTRAINT subscriptions_billing_cycle_check CHECK (billing_cycle IN ('monthly', 'yearly')),
    CONSTRAINT subscriptions_status_check CHECK (status IN ('active', 'trial', 'suspended', 'expired', 'cancelled'))
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_tenant_id        ON subscriptions (tenant_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status_end_date  ON subscriptions (status, end_date);

-- ── license_keys ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS license_keys (
    id              UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id       UUID          NOT NULL,
    subscription_id UUID,
    key_hash        VARCHAR(255)  NOT NULL,
    max_users       INTEGER       NOT NULL DEFAULT 10,
    max_branches    INTEGER       NOT NULL DEFAULT 1,
    expires_at      TIMESTAMPTZ,
    status          VARCHAR(50)   NOT NULL DEFAULT 'active',
    notes           TEXT,
    revoked_at      TIMESTAMPTZ,
    revoke_reason   TEXT,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT now(),

    CONSTRAINT license_keys_key_hash_unique UNIQUE (key_hash),
    CONSTRAINT license_keys_status_check CHECK (status IN ('active', 'expired', 'revoked', 'pending')),
    CONSTRAINT license_keys_max_users_positive CHECK (max_users > 0),
    CONSTRAINT license_keys_max_branches_positive CHECK (max_branches > 0)
);

CREATE INDEX IF NOT EXISTS idx_license_keys_tenant_id         ON license_keys (tenant_id);
CREATE INDEX IF NOT EXISTS idx_license_keys_key_hash          ON license_keys (key_hash);
CREATE INDEX IF NOT EXISTS idx_license_keys_status_expires_at ON license_keys (status, expires_at);

COMMIT;
