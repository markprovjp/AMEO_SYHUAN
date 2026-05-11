# System Design Review Before Implementation

## Review Date

2026-05-10

## Scope Reviewed

- POS order flow.
- Receipt and cup-label printing.
- Cash shift control.
- Bank QR payment.
- Google Sheets sync through Apps Script bridge.
- Excel/reporting/accounting data path.
- Admin operational controls.

## Current Verdict

Ready to start implementation as an MVP, with several explicit product decisions still open. The architecture is acceptable because backend/API remains the authority, Google Sheets is treated as a reporting copy, and Apps Script is isolated behind a sync worker.

Do not build POS-to-Apps-Script direct writes into production code. That would leak the secret and make spam/corruption easier.

Keep this file. It is the pre-code risk register and implementation gate, not a duplicate of the markmap. The markmap shows the system shape; this review records what must not be missed during coding.

Backend/database decision: use NestJS + PostgreSQL + Prisma for MVP. Do not use MongoDB as the primary database.

## Strengths

- Business authority is correctly placed in `apps/api`.
- PostgreSQL matches the transactional order/payment/shift/reporting model.
- POS is fast-operator focused, not a marketing screen.
- Printing is split into two roles: receipt printer and cup-label printer.
- Google Sheets sync has a proven path using the customer's Apps Script URL.
- QR bank payment is modeled separately from cash.
- End-of-day reconciliation is separate from staff's payment confirmation.
- Reporting/export flow is grounded in database records and auditable sheet copies.

## Risks Found

### P0 - Secret Leakage Risk

Apps Script Web App URL plus secret must never ship in frontend code. Keep both in backend env only.

Required implementation guard:

- POS calls API only.
- API worker calls Apps Script.
- `.env` and secrets stay ignored by git.

### P0 - Duplicate Sheet Rows On Retry

Apps Script append can duplicate rows if the worker times out after a successful append.

Required implementation guard:

- Add `idempotencyKey` to every sync event.
- Apps Script uses `LockService` and `SyncLedger` tab before append.
- Duplicate retry returns `ok=true, duplicate=true`.

### P1 - QR Payment Is Not Automatic Bank Confirmation

A displayed QR code does not prove money arrived. Staff confirmation is only operational evidence.

Required implementation guard:

- Store `paidConfirmedBy` and `paidConfirmedAt`.
- Keep `reconciliationStatus=pending` until manager/accountant checks bank statement.
- Admin dashboard must show pending QR reconciliation.

### P1 - Tax Export Needs Accountant Template

The system can prepare data, but tax treatment and exact Excel form need accountant confirmation.

Required implementation guard:

- Build generic `TaxExport` data first.
- Keep optional fields: customer name, buyer tax code, VAT rate, evidence reference.
- Add template-specific export after customer/accountant provides the real format.

### P1 - Google Sheets Is Not A Durable Database

Sheets are useful for reporting, but not reliable enough as the only record.

Required implementation guard:

- Persist DB transaction before sync.
- Failed sync does not lose order.
- Admin can retry failed jobs.

### P1 - MongoDB Is The Wrong Primary Store

MongoDB is weaker for this system's core path because order, payment, shift, cash control, audit, reconciliation, and reporting need relational constraints and transactional writes.

Required implementation guard:

- Use PostgreSQL for primary persistence.
- Use integer VND money columns.
- Use transactions around order creation.
- Use MongoDB only as a future secondary store if a specific non-critical use case appears.

### P2 - Printer Runtime Needs Real Hardware Decision

Browser print works for MVP but two printers and silent print usually need local print agent or LAN ESC/POS.

Required implementation guard:

- Implement browser fallback first.
- Keep `PrintDevice` role mapping in data model.
- Later add local print agent/LAN ESC/POS without changing order flow.

## Open Product Decisions

- QR type: static account QR or dynamic VietQR by exact order amount.
- Bank details: bank code, account number, account name, transfer content format.
- QR confirmation rule: staff manual confirm only or manager review for high amounts.
- Reconciliation cadence: per shift, daily, or weekly.
- Tax/export template: customer/accountant needs to provide final Excel columns.
- Receipt tax language: internal receipt only or VAT invoice workflow.
- Printer connection: browser, Windows driver, USB ESC/POS, or LAN ESC/POS.

## Implementation-Ready Slice

### Slice 1 - Core Order MVP

- API data model for user, shift, product, order, order item, payment, receipt.
- POS order entry and server-calculated totals.
- Manual cash and QR payment confirmation.
- Browser receipt preview.

### Slice 2 - Apps Script Sync

- `SyncJob` table.
- Backend worker posts to Apps Script.
- Apps Script `doPost` supports Orders, OrderItems, Payments, and SyncLedger.
- Admin shows sync status and retry.

### Slice 3 - Reporting

- Daily summary from DB.
- Export Orders/Payments/Shifts to Excel.
- Sheet tabs match documented schema.
- QR reconciliation view.

### Slice 4 - Printing Hardening

- Cup labels by quantity.
- Receipt reprint audit.
- Printer role mapping.
- Local print agent or LAN ESC/POS if hardware requires silent routing.

## Verification Plan

- Unit test server total calculation and discount permission.
- Integration test order creation creates sync jobs.
- Apps Script smoke test appends one order and rejects bad secret.
- Retry test proves same idempotency key does not duplicate rows.
- QR payment test proves pending reconciliation appears in admin/reporting.
- Excel export test totals match DB totals for the date range.
- Print preview test for 58mm/80mm receipt and cup-label quantity expansion.

## Final Gate Before Coding

Start coding only after these files are considered source of truth:

- `design/00-system-overview-markmap.md`
- `design/02-architecture.md`
- `design/06-google-sheets-sync.md`
- `design/07-admin-ui.md`
- `design/10-system-design-review.md`
- `.env.example`

If implementation discovers conflict, update design first, then code.
