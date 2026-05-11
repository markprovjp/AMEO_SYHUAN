# Admin UI System Design

## Decision

Admin uses a shadcn-admin-derived React/Vite app. It is operational software for the shop owner/manager, not a landing page.

Admin never owns business rules. It displays backend state and calls guarded API actions.

## Primary Users

- Manager: revenue, shifts, staff, menu, sync, reports.
- Shift lead: orders in current shift, cancellations, cash delta notes.
- Admin: system settings, printers, Google Sheets, bank QR, roles.
- Accountant/operator: exports, QR reconciliation, tax/accounting data.

## Navigation

- Tổng quan
- Bán hàng hôm nay
- Hóa đơn
- Ca làm
- Đối soát QR
- Kết ca và lệch tiền
- Menu sản phẩm
- Nhóm món
- Nhân viên
- Báo cáo
- Google Sheets Sync
- Mẫu in bill
- Mẫu in tem ly
- Cài đặt máy in
- Cài đặt QR ngân hàng
- Audit log

## Layout Rules

- Dense tables, filters, summaries, and detail sheets.
- No marketing hero blocks.
- Vietnamese UI copy with full dấu.
- High-risk actions require confirmation and reason input.
- Every high-risk mutation writes audit log through API.

## Workspaces

### Tổng quan

Cards:

- Doanh thu hôm nay.
- Số đơn hôm nay.
- Tiền mặt kỳ vọng.
- QR chờ đối soát.
- Đơn sync lỗi.
- Ca đang mở.

Charts/tables:

- Doanh thu theo giờ.
- Top món bán chạy.
- Nhân viên đang bán.
- Cảnh báo vận hành.

### Bán hàng hôm nay

Filters:

- Ngày.
- Ca.
- Nhân viên.
- Phương thức thanh toán.
- Trạng thái sync.

Rows:

- Mã đơn.
- Giờ tạo.
- Nhân viên.
- Loại đơn.
- Tổng tiền.
- Thanh toán.
- Trạng thái in.
- Trạng thái sync.

Actions:

- Xem chi tiết.
- In lại bill.
- In lại tem ly.
- Hủy đơn nếu có quyền.

### Hóa đơn

Detail view:

- Header bill.
- Items.
- Payments.
- Print history.
- Sync history.
- Audit history.

Guarded actions:

- Hủy hóa đơn.
- In lại bill.
- In lại tem ly.
- Ghi chú xử lý.

### Ca làm

Rows:

- Mã ca.
- Nhân viên.
- Mở ca.
- Đóng ca.
- Tiền đầu ca.
- Doanh thu tiền mặt.
- Doanh thu QR.
- Tiền kỳ vọng.
- Tiền đếm thực tế.
- Lệch tiền.
- Trạng thái duyệt.

Actions:

- Xem chi tiết ca.
- Duyệt lệch tiền.
- Xuất Excel ca.

### Đối soát QR

Purpose:

- Staff confirmation is not enough for accounting.
- Manager/accountant reconciles QR payments against bank statement.

Rows:

- Ngày.
- Mã đơn.
- Số tiền hệ thống.
- Số tiền ngân hàng.
- Ngân hàng.
- Mã giao dịch.
- Nhân viên xác nhận.
- Trạng thái đối soát.

Actions:

- Đánh dấu khớp.
- Đánh dấu lệch.
- Nhập mã giao dịch.
- Ghi chú.

### Menu sản phẩm

Entities:

- Category.
- Product.
- Variant/size.
- Price.
- Active/inactive.
- Recommended flag.

Guardrails:

- Price update requires audit.
- Product delete should be soft/inactive, not physical delete.
- Existing order item stores snapshots.

### Google Sheets Sync

Cards:

- Last successful sync.
- Pending jobs.
- Failed jobs.
- Apps Script status.

Rows:

- Job ID.
- Entity type.
- Entity ID.
- Target sheet.
- Attempt count.
- Last error.
- Created at.
- Updated at.

Actions:

- Retry selected.
- Retry all failed.
- Open Google Sheet.
- Run smoke test.

### Báo cáo

Exports:

- Doanh thu theo ngày.
- Doanh thu theo ca.
- Chi tiết hóa đơn.
- Chi tiết món bán.
- Thanh toán tiền mặt/QR.
- Lệch tiền cuối ca.
- Tax/accounting export.

Rules:

- Export from database or reconciled reporting data.
- Do not export from stale POS cache.
- Totals must match database aggregate for selected range.

### Cài đặt QR ngân hàng

Fields:

- QR enabled.
- QR mode: static or dynamic VietQR.
- Bank code.
- Account number.
- Account name.
- Transfer content template.
- Require transaction reference on reconciliation.

Rules:

- Mask account number where appropriate.
- Updating QR config is audit-sensitive.

### Cài đặt máy in

Fields:

- Receipt printer role mapping.
- Cup-label printer role mapping.
- Printer mode: browser, Windows driver, USB ESC/POS, LAN ESC/POS.
- Receipt paper width: 58mm or 80mm.
- Cup label size.
- Auto print receipt.
- Auto print cup labels.

Actions:

- Test receipt print.
- Test cup-label print.
- View print failures.

## API Contracts Needed

- `GET /admin/dashboard/summary`
- `GET /admin/orders`
- `GET /admin/orders/:id`
- `POST /admin/orders/:id/cancel`
- `POST /admin/orders/:id/reprint-receipt`
- `POST /admin/orders/:id/reprint-cup-labels`
- `GET /admin/shifts`
- `POST /admin/shifts/:id/approve-cash-delta`
- `GET /admin/payments/qr-reconciliation`
- `POST /admin/payments/:id/reconcile-qr`
- `GET /admin/sync-jobs`
- `POST /admin/sync-jobs/:id/retry`
- `POST /admin/sync-jobs/retry-failed`
- `GET /admin/reports/export`
- `GET /admin/audit-logs`
- `GET /admin/settings`
- `PATCH /admin/settings`

## Permissions

- `staff`: no admin access by default.
- `shift_lead`: current shift orders, limited cancellation, limited reprint.
- `manager`: dashboard, reports, shifts, menu, QR reconciliation.
- `admin`: settings, printer config, Google Sheets config, user management.

## Verification

- Typecheck admin.
- Browser smoke dashboard and primary tables.
- Verify guarded actions require reason where documented.
- Verify Vietnamese text does not lose dấu.
- Verify export totals match backend aggregate.
