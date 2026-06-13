# Appointments API Changelog

## v1.0.0 — Initial release

- POST /api/v1/appointments — create appointment
- GET /api/v1/appointments — list appointments with filters
- GET /api/v1/appointments/:id — get appointment by ID
- PATCH /api/v1/appointments/:id/check-in — check in patient
- PATCH /api/v1/appointments/:id/cancel — cancel appointment
- PATCH /api/v1/appointments/:id/no-show — mark as no-show
- POST /api/v1/appointments/:id/reschedule — reschedule appointment
- GET /api/v1/queue/today — get today's queue for a department
- GET /api/v1/providers/:providerId/availability — check provider availability
