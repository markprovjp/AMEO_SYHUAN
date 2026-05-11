# AI Prompt - Scaffold SY_HUAN POS/Admin System

You are a senior full-stack engineer working in `C:\Users\ADMIN\DEV2\SY_HUAN`.

Your task is to scaffold the first implementation slice for the A MEO Tea & Coffee POS/admin system. Do not invent a different architecture. Follow the repo design files exactly.

## Read First

Read these files before editing:

1. `AGENTS.md`
2. `docs/codex-agent-quickstart-lite.md`
3. `design/00-system-overview-markmap.md`
4. `design/02-architecture.md`
5. `design/06-google-sheets-sync.md`
6. `design/07-admin-ui.md`
7. `design/10-system-design-review.md`
8. `.env.example`

## Fixed Decisions

- Backend: NestJS + TypeScript.
- Primary database: PostgreSQL.
- ORM: Prisma for MVP.
- Do not use MongoDB as the primary database.
- POS: React/Vite, touch-first selling surface.
- Admin: React/Vite, shadcn-admin-derived operational UI.
- Google Sheets sync: backend sync worker calls Apps Script bridge.
- POS must not call Apps Script directly.
- Google Sheets is a reporting copy, not source of truth.
- Money is integer VND. Do not use floating point for money.
- Vietnamese UI/API copy must keep full dấu.

## Data Rules

- API calculates money totals from saved menu and order data.
- Sync jobs use an idempotency key so retries do not duplicate rows.
- QR bank payment starts with staff confirmation, then manager/accounting reconciliation later.
- Sensitive operations keep a reason and history record through API.

## Scaffold Target

Build the smallest useful scaffold that prepares real implementation without overbuilding.

Create or update:

- Root workspace config if missing.
- `apps/api` NestJS app.
- `apps/pos` React/Vite app skeleton.
- `apps/admin` React/Vite app skeleton.
- `packages/shared` for shared enums/schemas/types.
- Prisma schema for core entities.
- Basic API module layout.
- Minimal env/config validation.
- Minimal seed data for A MEO menu/staff where reasonable.
- Basic Google Sheets sync worker interface and Apps Script client stub behind backend env.
- Basic admin routes/pages matching `design/07-admin-ui.md`.
- Basic POS shell with shift/order/cart/payment/print placeholders.

## Backend Scope

Create module boundaries, DTO/schema placement, and service stubs for:

- `auth`
- `users`
- `catalog`
- `orders`
- `payments`
- `receipts`
- `printing`
- `shifts`
- `cash-control`
- `google-sheets-sync`
- `reports`
- `settings`
- `audit`

Do not implement every endpoint fully. Implement enough structure that next tasks can fill real logic safely.

Prisma entities must cover at least:

- User
- ProductCategory
- Product
- ProductVariant
- Shift
- Order
- OrderItem
- Payment
- Receipt
- CupLabel
- PrintDevice
- PrintJob
- SyncJob
- CashMovement
- AuditLog

Use enums for:

- Role
- OrderType
- OrderStatus
- PaymentMethod
- PaymentStatus
- ReconciliationStatus
- SyncJobStatus
- PrintJobStatus
- AuditAction

## Google Sheets / Apps Script Scope

Use env names from `.env.example`:

- `GOOGLE_SHEETS_ENABLED`
- `GOOGLE_SHEETS_SYNC_MODE`
- `GOOGLE_APPS_SCRIPT_WEB_APP_URL`
- `GOOGLE_APPS_SCRIPT_SECRET`

Implement the API-side Google Sheets client stub:

- Builds JSON payload matching `design/06-google-sheets-sync.md`.
- Includes `secret` only server-side.
- Uses `idempotencyKey`.
- Records success/failure in `SyncJob` shape.
- Does not call the real script during tests unless explicitly configured.

## Admin Scope

Create operational route/page skeletons for:

- Tổng quan
- Bán hàng hôm nay
- Hóa đơn
- Ca làm
- Đối soát QR
- Kết ca và lệch tiền
- Menu sản phẩm
- Nhân viên
- Báo cáo
- Đồng bộ Google Sheets
- Mẫu in bill
- Mẫu in tem ly
- Cài đặt máy in
- Cài đặt QR ngân hàng
- Lịch sử thao tác

Use compact admin layouts. No marketing homepage.

## POS Scope

Create first screen as selling surface after login/shift state placeholder:

- Category rail.
- Product grid.
- Cart.
- Order type: Mang về / Dùng tại quán.
- Payment method: cash / bank QR.
- Print bill placeholder.
- Print cup labels placeholder.
- Shift/printer/sync status indicators.

## Quality Bar

- Keep changes surgical.
- Prefer existing repo patterns and instructions.
- Avoid speculative abstractions.
- Add comments only when they clarify non-obvious logic.
- Do not open or commit local sensitive config.
- Do not use destructive git commands.

## Verification

After scaffolding, run the strongest available checks:

1. `pnpm install` if dependencies changed and install is needed.
2. `pnpm typecheck` if scripts exist.
3. `pnpm lint` if scripts exist.
4. `pnpm test` if scripts exist.
5. API targeted check if package exists: `pnpm --filter @sy-huan/api typecheck`.
6. Admin targeted check if package exists: `pnpm --filter @sy-huan/admin typecheck`.
7. POS targeted check if package exists: `pnpm --filter @sy-huan/pos typecheck`.

If a check cannot run, say exactly why.

## Deliverable

Return:

- Actions taken.
- Files created/modified.
- Verification commands and results.
- Known remaining gaps.
- Next recommended implementation slice.

Keep final response concise and technical.


