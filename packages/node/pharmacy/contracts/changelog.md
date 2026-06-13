# Pharmacy API Changelog

## v1.0.0 — 2026-06-13

### Added
- Initial API release for HealthOS Pharmacy service
- `GET /api/v1/dispensing/queue` — list prescription dispensing queue with optional status filter
- `POST /api/v1/dispensing/dispense/:prescriptionId` — dispense a prescription (full or partial), decrements stock batches
- `GET /api/v1/dispensing/dispenses/:dispenseId` — retrieve a dispense record with items
- `GET /api/v1/stock` — list stock items with category/status filters and pagination
- `POST /api/v1/stock` — create a new stock item
- `GET /api/v1/stock/low` — list items where stock_on_hand <= reorder_level
- `GET /api/v1/stock/:stockItemId` — get a single stock item
- `PATCH /api/v1/stock/:stockItemId` — update stock item metadata
- `POST /api/v1/stock/:stockItemId/receive` — receive a new stock batch
- `POST /api/v1/stock/:stockItemId/adjust` — manual stock quantity adjustment
- All endpoints are tenant-scoped via `x-tenant-id` header
