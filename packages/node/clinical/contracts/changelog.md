# Clinical API Changelog

## [0.1.0] - 2026-06-13

### Added
- Initial API contract for clinical encounters (v1)
- Encounter CRUD with status lifecycle: draft → in_progress → finalized → discharged
- Encounter finalization lock (immutable once finalized)
- Diagnosis management (add/remove) linked to encounters
- Prescription management with item-level detail
- ICD-10 code search endpoint (full-text trigram search)
- Discharge summary via encounter discharge endpoint
- All resources scoped by tenant_id
