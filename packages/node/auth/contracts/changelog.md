# Auth API Changelog

## v1.0.0

Initial release.

### Endpoints added
- `POST /auth/login` — authenticates a user with email, password, and tenantCode; returns JWT access token and refresh token
- `POST /auth/logout` — revokes the caller's current session (requires Bearer token)
- `POST /auth/refresh` — validates and rotates a refresh token, returning a new token pair
- `POST /auth/forgot-password` — initiates the password reset flow by sending a reset link to the user's email
- `POST /auth/reset-password` — completes the password reset flow using the emailed token

### Notes
- All tokens are JWT signed with HS256
- Refresh tokens are stored as SHA-256 hashes in PostgreSQL `sessions` table
- Rate limiting is applied to `/auth/login` (10 req/min per IP)
- Password resets expire after 1 hour
