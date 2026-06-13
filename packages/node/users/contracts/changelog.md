# Contracts Changelog — @healthos/users

## [1.0.0] — 2026-06-13

### Added
- Initial OpenAPI v1 spec covering:
  - `GET /users` — list users with tenant-scoped filters (role, status, department, branch)
  - `POST /users` — invite a user (creates Invitation record)
  - `GET /users/:id` — get user by ID
  - `PATCH /users/:id` — update user profile/role
  - `POST /users/:id/deactivate` — set user status to inactive
  - `POST /users/:id/reactivate` — set user status back to active
  - `POST /users/:id/reset-password` — trigger password reset flow
  - `POST /users/:id/force-logout` — revoke all active sessions
  - `GET /departments` — list departments for a tenant
  - `POST /departments` — create a department
  - `PATCH /departments/:id` — update a department
  - `GET /branches` — list branches for a tenant (external IDs)
- Schemas: User, Department, Invitation, UserRole enum, UserStatus enum, Pagination
