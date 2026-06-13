# Patients API Contract Changelog

## [1.0.0] - 2026-06-13

### Added
- Initial contract for `@healthos/patients` service
- `GET /patients` — search patients with pagination and filtering
- `POST /patients` — register a new patient with MRN auto-generation
- `GET /patients/:id` — retrieve patient by ID
- `PUT /patients/:id` — update patient record
- `GET /patients/:id/timeline` — patient clinical timeline
- `POST /patients/check-duplicate` — fuzzy duplicate detection on name+dob+phone
- OpenAPI 3.0.3 schema for all request/response bodies
- Tenant-scoped via `x-tenant-id` header on all endpoints
