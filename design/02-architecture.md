# Architecture Decision

## Decision

Use this stack for MVP implementation:

- Backend: NestJS + TypeScript.
- Primary database: PostgreSQL.
- ORM/query layer: Prisma for MVP.
- Validation: Zod at API boundaries.
- Cache/queue: start in database-backed jobs; add Redis/BullMQ only when needed.
- Google Sheets: Apps Script bridge behind backend sync worker.
- Admin: React/Vite shadcn-admin-derived app.
- POS: React/Vite touch-first app.

Do not use MongoDB as the primary database for this system.

## Why PostgreSQL

The core data is relational and transactional:

- Orders have many order items.
- Payments belong to orders.
- Receipts and reprints belong to orders.
- Shifts group orders, cash movements, expected cash, counted cash, and deltas.
- QR payments need reconciliation states.
- Reports need joins and date-range aggregates.
- Accounting/export rows need stable constraints and auditability.

PostgreSQL is the safer default for these requirements because it gives:

- ACID transactions for order + payment + receipt + sync-job creation.
- Foreign keys and constraints.
- Strong date-range reporting.
- Reliable integer money columns for VND.
- JSONB only where flexible payloads are useful, such as print payload or sync error details.

## Why Not MongoDB As Primary

MongoDB would make the first version easier only if the data were mostly independent documents. This system is not that shape.

Using MongoDB as the main store would make these paths weaker or more manual:

- Order/payment/shift consistency.
- Cash reconciliation.
- Audit-sensitive cancellation and reprint history.
- Daily revenue reports.
- Excel/accounting export.
- Preventing duplicate sync rows.

MongoDB can be reconsidered later only for secondary use cases:

- Append-only telemetry.
- Search/index denormalization.
- Raw external webhook archives.

It should not own money, orders, shifts, or reconciliation.

## Runtime Shape

### API

- `apps/api` owns business logic.
- Controllers stay thin.
- Services perform transactional workflows.
- DTOs validate inputs with Zod.
- API never trusts frontend totals.

### Database

Use PostgreSQL tables for:

- `users`
- `roles`
- `product_categories`
- `products`
- `product_variants`
- `shifts`
- `orders`
- `order_items`
- `payments`
- `receipts`
- `cup_labels`
- `print_devices`
- `print_jobs`
- `sync_jobs`
- `cash_movements`
- `audit_logs`

Money columns use integer VND, not floating point.

### Sync Worker

- API transaction creates `sync_jobs`.
- Worker posts to Apps Script URL with backend-only secret.
- Failed sync is retried and visible in admin.
- Google Sheets is reporting copy, not source of truth.

### Printing

- Browser print fallback first.
- Keep `PrintDevice` role mapping from day one.
- Add local print agent or LAN ESC/POS after real hardware is known.

## Deployment Direction

MVP can run locally at the shop:

- PostgreSQL local or small managed instance.
- API on the POS/admin machine or mini PC.
- POS/admin web app on LAN.
- Apps Script sync to customer's Google Sheet.

If cloud is chosen later, keep the same boundaries and only move API/PostgreSQL hosting.

## Open Decisions Before Coding

- PostgreSQL local Docker vs installed PostgreSQL service.
- Prisma migration naming and seed data strategy.
- Static QR vs dynamic VietQR by exact amount.
- Browser print only vs local print agent in MVP.
