# Billing API Changelog

## v1.0.0 — 2026-06-13

### Added
- `GET /api/v1/invoices` — list invoices with tenant/patient/status filters and pagination
- `POST /api/v1/invoices` — create a new draft invoice with optional line items
- `GET /api/v1/invoices/:invoiceId` — retrieve invoice by ID including line items
- `PUT /api/v1/invoices/:invoiceId` — update a draft invoice (draft-only mutation)
- `POST /api/v1/invoices/:invoiceId/post` — post (finalize) invoice, making it immutable
- `POST /api/v1/invoices/:invoiceId/void` — void a posted invoice
- `GET /api/v1/invoices/:invoiceId/pdf` — retrieve invoice as PDF
- `GET /api/v1/payments` — list payments with tenant/invoice/patient filters and pagination
- `POST /api/v1/payments` — record a payment against an invoice
- `GET /api/v1/payments/:paymentId` — retrieve payment by ID
- `POST /api/v1/payments/:paymentId/reverse` — reverse a payment
- `POST /api/v1/refunds` — process a refund against a payment

### Notes
- Financial records are immutable once posted
- Soft delete only applies to draft invoices
- Invoice numbers follow the format: `INV-YYYYMMDD-NNNN` (tenant-scoped sequence)
- `balance_amount` is a generated column: `total_amount - paid_amount`
- Payment recording automatically recalculates invoice status (`paid` / `partially_paid`)
