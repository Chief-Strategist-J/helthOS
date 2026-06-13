-- migration:    0001_init
-- description:  Initial schema — users, departments, invitations
-- author:       healthos-platform
-- date:         2026-06-13
-- depends_on:   none
-- reversible:   yes
-- lock_risk:    low (new tables, no existing data)
-- rows_affected: 0
-- reason:       Bootstrap the users service database with core tenant-scoped tables

BEGIN;

-- ─── users ────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS users (
    id              UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id       UUID          NOT NULL,
    branch_id       UUID,
    department_id   UUID,
    email           VARCHAR(255)  NOT NULL,
    password_hash   VARCHAR(255),
    first_name      VARCHAR(100)  NOT NULL,
    last_name       VARCHAR(100)  NOT NULL,
    role            VARCHAR(50)   NOT NULL,
    status          VARCHAR(50)   NOT NULL DEFAULT 'invited',
    phone           VARCHAR(50),
    last_login_at   TIMESTAMPTZ,
    invited_by      UUID,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT now(),
    deleted_at      TIMESTAMPTZ,

    CONSTRAINT uq_users_tenant_email UNIQUE (tenant_id, email)
);

CREATE INDEX IF NOT EXISTS idx_users_tenant_id
    ON users (tenant_id);

CREATE INDEX IF NOT EXISTS idx_users_tenant_role
    ON users (tenant_id, role);

CREATE INDEX IF NOT EXISTS idx_users_tenant_status
    ON users (tenant_id, status);

-- ─── departments ──────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS departments (
    id          UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id   UUID          NOT NULL,
    name        VARCHAR(100)  NOT NULL,
    code        VARCHAR(20),
    description TEXT,
    status      VARCHAR(50)   NOT NULL DEFAULT 'active',
    created_at  TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ   NOT NULL DEFAULT now(),

    CONSTRAINT uq_departments_tenant_code UNIQUE (tenant_id, code)
);

CREATE INDEX IF NOT EXISTS idx_departments_tenant_id
    ON departments (tenant_id);

-- ─── invitations ──────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS invitations (
    id            UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id     UUID          NOT NULL,
    email         VARCHAR(255)  NOT NULL,
    role          VARCHAR(50)   NOT NULL,
    department_id UUID,
    branch_id     UUID,
    token_hash    VARCHAR(255)  NOT NULL UNIQUE,
    expires_at    TIMESTAMPTZ   NOT NULL,
    accepted_at   TIMESTAMPTZ,
    created_by    UUID,
    created_at    TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_invitations_token_hash
    ON invitations (token_hash);

CREATE INDEX IF NOT EXISTS idx_invitations_tenant_email
    ON invitations (tenant_id, email);

COMMIT;
