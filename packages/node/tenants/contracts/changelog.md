# Tenants API Contract Changelog

## v1.0.0 — 2026-06-13

### Added
- Initial contract for platform-admin tenant management API
- `GET /admin/tenants` — paginated tenant list with filters
- `POST /admin/tenants` — create tenant
- `GET /admin/tenants/{id}` — get tenant
- `PUT /admin/tenants/{id}` — update tenant
- `DELETE /admin/tenants/{id}` — soft-delete tenant
- `POST /admin/tenants/{id}/activate` — activate tenant
- `POST /admin/tenants/{id}/suspend` — suspend tenant
- `POST /admin/tenants/{id}/reactivate` — reactivate tenant
- `GET/POST /admin/subscriptions` — subscription CRUD
- `GET/PUT /admin/subscriptions/{id}` — subscription read/update
- `POST /admin/subscriptions/{id}/renew` — renew subscription
- `POST /admin/subscriptions/{id}/suspend` — suspend subscription
- `GET/POST /admin/license-keys` — list and generate keys
- `POST /admin/license-keys/{id}/revoke` — revoke key
- `POST /admin/license-keys/{id}/regenerate` — regenerate key
- `GET/POST /admin/branches` — branch CRUD (tenant-scoped)
- `GET/PUT/DELETE /admin/branches/{id}` — branch management
- `GET /admin/dashboard` — platform metrics aggregation

### Schema Definitions
- `Tenant`, `TenantListItem`, `CreateTenantRequest`, `UpdateTenantRequest`
- `Subscription`, `CreateSubscriptionRequest`, `UpdateSubscriptionRequest`
- `LicenseKey`, `GenerateLicenseRequest`, `GenerateLicenseResponse`
- `Branch`, `CreateBranchRequest`, `UpdateBranchRequest`
- `PlatformMetrics`
- Shared: `SuspendRequest`, `StatusResponse`, `ErrorResponse`, `PaginatedTenants`, `PaginatedSubscriptions`

### Notes
- All entities are platform-level; no `tenant_id` on tenants/subscriptions/license_keys themselves
- `licenseKey` raw value returned only on generation — never stored, never re-exposed
- Soft-delete pattern used throughout (deletedAt field)
