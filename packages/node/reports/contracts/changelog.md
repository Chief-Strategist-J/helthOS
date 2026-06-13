# API Changelog — @healthos/reports

## [Unreleased]

## [1.0.0] — 2026-06-13

### Added
- `GET /api/v1/reports/summary` — Summary report for a tenant
- `GET /api/v1/reports/revenue` — Revenue report with daily breakdown
- `GET /api/v1/reports/patients` — Patient analytics
- `GET /api/v1/reports/audit` — Audit log with filters and pagination
- `POST /api/v1/reports/audit/ingest` — Internal endpoint to ingest audit events from other services
- `GET /api/v1/reports/tenants/metrics` — Platform-wide metrics (platform admin only)
