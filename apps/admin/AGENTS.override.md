# apps/admin Constitution

## Scope

- `apps/admin` is the management UI for A MEO operations.
- Admin UI should be cloned/adapted from `https://github.com/satnaing/shadcn-admin` when scaffolded.
- Admin consumes API contracts and must not own business authority.

## UI Direction

- Operational dashboard, not marketing site.
- Use shadcn/ui, Tailwind, Radix, Lucide, TanStack Router/Table/Query patterns.
- Keep screens dense, readable, and action-safe.
- Use Vietnamese operator copy with full dấu.
- Prefer tables, filters, sidebars, detail pages/sheets, guarded actions.

## Required Workspaces

- Tổng quan
- Bán hàng hôm nay
- Hóa đơn
- Ca làm
- Kết ca và lệch tiền
- Menu sản phẩm
- Nhóm món
- Nhân viên
- Báo cáo
- Google Sheets Sync
- Mẫu in bill
- Cài đặt
- Audit log

## Rules

- No business totals calculated as authority in admin.
- Destructive/high-risk actions require confirmation and backend audit.
- Show sync and audit evidence for trust-sensitive screens.
- Do not expose raw internal IDs as the primary UI.
- Do not turn admin pages into decorative analytics-only dashboards.

## Verification

- Run `pnpm --filter @sy-huan/admin typecheck` after admin code changes when the package exists.
- Use browser verification for meaningful layout/interaction work.
