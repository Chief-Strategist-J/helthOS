-- migration:    0001
-- description:  initial auth schema for sessions and password resets
-- author:       system
-- date:         2026-06-13
-- depends_on:   none
-- reversible:   YES
-- lock_risk:    LOW
-- rows_affected: schema only
-- reason:       authentication service initial tables

BEGIN;

CREATE TABLE IF NOT EXISTS sessions (
  id                  UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID         NOT NULL,
  tenant_id           UUID         NOT NULL,
  refresh_token_hash  VARCHAR(255) NOT NULL,
  device_info         JSONB,
  ip_address          INET,
  user_agent          TEXT,
  expires_at          TIMESTAMPTZ  NOT NULL,
  revoked_at          TIMESTAMPTZ,
  created_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_sessions_user_id            ON sessions(user_id);
CREATE INDEX idx_sessions_tenant_id          ON sessions(tenant_id);
CREATE INDEX idx_sessions_refresh_token_hash ON sessions(refresh_token_hash);
CREATE INDEX idx_sessions_expires_at         ON sessions(expires_at);

CREATE TABLE IF NOT EXISTS password_resets (
  id          UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID         NOT NULL,
  tenant_id   UUID         NOT NULL,
  token_hash  VARCHAR(255) NOT NULL UNIQUE,
  expires_at  TIMESTAMPTZ  NOT NULL,
  used_at     TIMESTAMPTZ,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_password_resets_token_hash ON password_resets(token_hash);
CREATE INDEX idx_password_resets_user_id    ON password_resets(user_id);

COMMIT;
