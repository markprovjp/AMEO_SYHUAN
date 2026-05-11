# apps/api Constitution

## Scope

- `apps/api` is the backend authority for SY_HUAN.
- Default backend stack: NestJS + TypeScript.
- Business rules live in services, not controllers and not frontend apps.

## Module Shape

Prefer this shape per domain:

- `<domain>.module.ts`
- `<domain>.controller.ts`
- `<domain>.service.ts`
- `dto/` for request/response schemas and Zod validation
- `entities/` or `models/` for persistence-facing types
- `guards/` when domain-specific authorization is needed

## Core Modules

- `auth`
- `users`
- `catalog`
- `orders`
- `payments`
- `receipts`
- `shifts`
- `cash-control`
- `google-sheets-sync`
- `reports`
- `settings`
- `audit`

## Rules

- Validate all external input with Zod before service logic.
- Calculate order totals, discounts, payment state, expected cash, counted cash delta, and warnings on the server.
- Do not trust frontend totals.
- Do not physically delete audit-sensitive records.
- Use audit logs for login, shift open/close, order create/cancel, discount, receipt reprint, price update, cash movement, and sync config changes.
- Google Sheets sync must be retryable and must not block local order persistence.
- Keep secrets in env only.

## Verification

- Run `pnpm --filter @sy-huan/api typecheck` after API code changes when the package exists.
- Run targeted tests for changed modules when available.
- For docs-only API planning, verify against `design/00-system-overview-markmap.md`.
