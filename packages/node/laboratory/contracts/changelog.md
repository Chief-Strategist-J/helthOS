# Laboratory API Changelog

## v1.0.0 — 2026-06-13

### Added
- Initial release of the HealthOS Laboratory API
- Lab order lifecycle management (create, list, get, update status, cancel)
- Result entry endpoint with field-level capture (value, unit, reference range, flags)
- Supervisor verification workflow — only users with isSupervisor flag may verify
- Result release endpoint — makes results visible to clinicians; emits `lab.result-released` event
- Test catalog CRUD with search by name, code, and category
- Full tenant scoping via `X-Tenant-ID` header on all order/result endpoints
- OpenAPI 3.0.3 specification covering all routes
