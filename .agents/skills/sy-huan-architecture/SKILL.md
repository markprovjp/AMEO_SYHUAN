---
name: sy-huan-architecture
description: Architecture and implementation guide for the SY_HUAN monorepo: NestJS API authority, shadcn-admin management UI, POS UI, Google Sheets sync, receipt printing, and shift cash control.
---

# SY_HUAN Architecture

## Stack Assumptions

- `apps/api`: NestJS backend authority.
- `apps/admin`: shadcn-admin-derived React/Vite admin.
- `apps/pos`: React/Vite POS UI unless a later design doc changes it.
- `packages/shared`: framework-agnostic schemas, types, constants, validators.
- `packages/ui`: shared UI components only when truly shared.
- Database: PostgreSQL preferred for source of truth.
- Google Sheets: reporting/sync target, not the only source of truth.

## Rules

- Keep business logic in API services.
- Keep controllers thin.
- Validate inputs with Zod.
- Audit trust-sensitive mutations.
- Do not let admin or POS invent totals, permissions, or cash delta authority.
- Document architecture changes in `design/` or `docs/` in the same task.

## Good Placement

- Catalog/order/shift/payment logic: `apps/api/src/modules/*`.
- Shared DTO/schema/enums: `packages/shared` only if framework-free.
- Admin tables/forms: `apps/admin/src/features/<workspace>`.
- POS order/cart/print UI: `apps/pos/src/features/<flow>`.
- Printer helpers: API service or `infra` helper depending on runtime boundary.

## Verification

- Recheck `AGENTS.md` and relevant app constitution.
- Pair with `sy-huan-quality-gate` after meaningful changes.
