# API Changelog — @healthos/inventory

All notable API changes to the Inventory service are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

---

## [1.0.0] — 2026-06-13

### Added
- Initial release of the HealthOS Inventory API (Stage 0 prototype).
- `GET /api/v1/items` — paginated list of inventory items with category and status filters.
- `POST /api/v1/items` — create a new inventory item (consumable, supply, equipment, linen, stationary, other).
- `GET /api/v1/items/:itemId` — retrieve a single inventory item by ID.
- `PATCH /api/v1/items/:itemId` — update item metadata (name, SKU, category, unit, reorder level, location, status).
- `GET /api/v1/movements` — paginated list of stock movements with item, type, and date range filters.
- `POST /api/v1/movements` — record an immutable stock movement (receive, dispense, transfer, adjustment, waste, return); automatically updates stock-on-hand and emits `stock.low-alert` when stock falls at or below reorder level.
- `GET /api/v1/low-stock` — list items at or below their reorder level, optionally filtered by category.
- `GET /api/v1/purchase-requests` — paginated list of purchase requests with status filter.
- `POST /api/v1/purchase-requests` — create a draft purchase request with one or more line items.
- `GET /api/v1/purchase-requests/:requestId` — retrieve a single purchase request with its line items.
- `PATCH /api/v1/purchase-requests/:requestId` — advance or reject a purchase request status.
- All endpoints require `x-tenant-id` header for tenant scoping.
- Standard paginated envelope: `{ data: [...], meta: { page, limit, total } }`.
- Standard error envelope: `{ error: { code, message, details? } }`.
