# SY_HUAN - A MEO POS System Map

> Dùng file này để mở bằng Markmap và chốt toàn cảnh thiết kế trước khi code. Phạm vi: nhân viên đăng nhập, khách order, chọn món, xác nhận, in bill, đẩy dữ liệu vào Google Sheets, kết ca và cảnh báo lệch tiền.

## Nguồn ngữ cảnh

### Trao đổi nghiệp vụ 10/05/2026

- Nhân viên vào đăng nhập
- Khách order
- Chọn món
- Xác nhận
- Ra bill
- In trên máy tại quán
- Dữ liệu đổ vào Google Sheets để lưu và báo cáo
- Cuối ca kết ca
- Theo dõi đầu ca có bao nhiêu tiền, cuối ca có bao nhiêu tiền
- Cảnh báo để giảm gian lận của nhân viên
- Bổ sung luồng in khi order nhiều ly mang đi:
  - Máy in 1: in tem/tên sản phẩm để dán vào từng ly, tránh giao nhầm khách
  - Máy in dưới/quầy tính tiền: in bill thanh toán cho khách hoặc lưu quầy
  - Một đơn có nhiều ly thì tem ly phải in theo từng ly, không chỉ in một dòng tổng
- Bổ sung trao đổi với khách về quyết toán/báo cáo:
  - Có thanh toán qua quét QR ngân hàng
  - Dữ liệu đơn hàng cần đẩy vào Google Sheets để xuất Excel
  - Dùng dữ liệu đó làm báo cáo, đối soát, chứng từ nội bộ và chuẩn bị quyết toán thuế
  - Google Sheet hiện đã test ghi được qua Apps Script Web App

### Ảnh bill thực tế

- Quán: A MEO Tea & Coffee
- Địa chỉ: 246 Lê Hồng Phong, P. Phước Hải, TP. Nha Trang
- Số điện thoại: 0326 941 727
- Mẫu bill có các vùng chính:
  - Logo và thông tin quán
  - Loại đơn: Mang về
  - Mã hóa đơn: ví dụ `HD012034`
  - Nhân viên: ví dụ `Văn Hơn`
  - Giờ in: ví dụ `07/05/2026 08:48`
  - Bảng món: tên hàng, đơn giá, số lượng, thành tiền
  - Tổng tiền hàng, chiết khấu, tổng cộng
  - Khách lẻ và điểm tích lũy
  - Lời cảm ơn

### Ảnh menu thực tế

- Nhóm sản phẩm chính:
  - Cà phê máy
  - Matcha
  - Trà sữa
  - Trà trái cây
  - Nước ép
  - Sữa chua lắc
- Giá có nhiều kiểu:
  - Một mức giá: ví dụ `Cam vắt 20`
  - Hai size hoặc hai biến thể giá: ví dụ `Matcha latte 25 30`
  - Món đề xuất hoặc món nổi bật
- File ảnh menu đang có trong repo: `images/menu_*.png`, `images/menu_*.gif`, `images/menu_31.jpg`

### PMTL_VN pattern nên học

- `design/` là nguồn sự thật kiến trúc
- Tách rõ app theo vai trò:
  - POS/operator app cho nhân viên bán hàng
  - Admin app cho quản lý
  - API backend là authority nghiệp vụ
  - Shared package chỉ chứa kiểu dữ liệu và helper không phụ thuộc framework
- Có skill routing riêng cho repo để agent không làm lan man
- Có hook guard để chặn lệnh nguy hiểm và nhắc verify sau khi sửa file
- Có quality gate tối thiểu: format, typecheck, lint, test hoặc smoke flow theo phạm vi thay đổi

### shadcn-admin reference

- Repo tham chiếu: `https://github.com/satnaing/shadcn-admin`
- Dùng làm nền admin UI, không copy y nguyên nghiệp vụ
- Điểm nên lấy:
  - Vite + React + TypeScript
  - shadcn/ui + Tailwind + Radix
  - TanStack Router
  - bảng dữ liệu, sidebar, command search, layout responsive
  - light/dark mode
  - form validation bằng Zod
  - icon bằng Lucide
- Cần custom riêng cho A MEO:
  - dashboard doanh thu theo ca
  - quản lý món và size giá
  - quản lý nhân viên
  - kết ca và cảnh báo lệch tiền
  - trạng thái đồng bộ Google Sheets
  - cấu hình mẫu in bill

## Mục tiêu sản phẩm

### POS nhân viên

- Đăng nhập nhanh
- Mở ca
- Nhập tiền đầu ca
- Kiểm tra máy in
- Nhận order
- Chọn món theo nhóm
- Chọn size hoặc biến thể giá
- Chỉnh số lượng
- Thêm ghi chú món
- Chọn loại đơn:
  - Mang về
  - Dùng tại quán
  - Giao hàng nếu cần sau
- Áp dụng chiết khấu nếu có quyền
- Xác nhận thanh toán
- Thanh toán tiền mặt hoặc QR ngân hàng
- In tem ly cho đơn mang đi hoặc đơn có nhiều ly
- In bill nhiệt
- Lưu đơn vào hệ thống
- Đẩy đơn sang Google Sheets
- Kết ca

### Admin quản lý

- Dashboard tổng quan
- Xem doanh thu hôm nay
- Xem doanh thu theo ca
- Xem số đơn, giá trị trung bình, món bán chạy
- Quản lý menu
- Quản lý nhóm món
- Quản lý giá theo size
- Quản lý nhân viên và phân quyền
- Quản lý ca làm
- Xem lịch sử hóa đơn
- Hủy hóa đơn có lý do và log
- Theo dõi lệch tiền cuối ca
- Cấu hình Google Sheets
- Cấu hình QR ngân hàng và đối soát thanh toán
- Cấu hình máy in tem ly, máy in bill và mẫu in
- Xuất báo cáo
- Xuất Excel phục vụ đối soát, chứng từ và quyết toán thuế

### Backend authority

- Giữ nghiệp vụ chính ở server
- Không để frontend tự quyết số tiền cuối cùng
- Tính tổng đơn, chiết khấu, thanh toán, ca, chênh lệch tiền ở server
- Phân biệt tiền mặt, QR ngân hàng, trạng thái đã thu và trạng thái đối soát
- Ghi audit log cho thao tác nhạy cảm
- Có queue đồng bộ Google Sheets
- Có cơ chế retry khi mạng lỗi

## Luồng nghiệp vụ chính

### Luồng đầu ca

- Nhân viên đăng nhập
- Chọn `Mở ca`
- Nhập tiền đầu ca
- Hệ thống ghi `openingCash`
- Kiểm tra máy in
- Kiểm tra trạng thái Google Sheets
- Bắt đầu nhận order

### Luồng bán hàng

- Khách order
- Nhân viên chọn nhóm món
- Nhân viên chọn món
- Nhân viên chọn size hoặc biến thể giá
- Hệ thống đưa món vào giỏ
- Nhân viên kiểm tra lại đơn
- Nhân viên bấm xác nhận
- Server tính tổng tiền
- Server tạo mã hóa đơn
- Thanh toán được ghi nhận
- Nếu thanh toán QR:
  - POS hiển thị QR ngân hàng theo số tiền server tính
  - Nhân viên xác nhận đã nhận tiền sau khi kiểm tra app ngân hàng
  - Hệ thống ghi `paymentMethod=bank_qr` và trạng thái đối soát ban đầu
- Hệ thống tạo job in:
  - Tem ly cho từng sản phẩm cần dán ly
  - Bill tính tiền cho hóa đơn
- Máy in tem ly in trước hoặc song song để quầy pha chế dán ly
- Máy in bill in hóa đơn thanh toán
- Đơn được lưu database
- Job sync đẩy sang Google Sheets

### Luồng in tem ly

- Mục đích:
  - Dán đúng tên món lên từng ly khi khách order mang đi
  - Giảm nhầm món khi một khách mua nhiều ly hoặc nhiều khách chờ cùng lúc
- Khi kích hoạt:
  - Đơn `Mang về`
  - Hoặc đơn có nhiều ly và nhân viên bật `In tem ly`
  - Có thể cấu hình không in tem cho món không cần dán ly
- Input mỗi tem:
  - Mã hóa đơn
  - Số thứ tự ly trong đơn, ví dụ `2/5`
  - Tên sản phẩm
  - Size hoặc biến thể
  - Ghi chú món, ví dụ `ít đá`, `50% đường`
  - Loại đơn, ví dụ `Mang về`
  - Thời gian order
  - Nhân viên nếu cần đối soát
- Output:
  - Một tem cho mỗi đơn vị sản phẩm cần dán ly
  - Ví dụ order `Trà sữa size M x3` thì in 3 tem riêng, không in 1 tem ghi `x3`
  - Tem không cần giá tiền nếu chỉ dùng để dán ly
- Máy in đích:
  - Logical printer `CUP_LABEL_PRINTER`
  - Là máy in 1 ở khu pha chế/dán ly
  - Có thể là máy in tem decal hoặc máy in nhiệt cắt giấy nhỏ nếu giai đoạn đầu chưa có máy tem
- Lỗi in:
  - Nếu máy tem lỗi, POS phải báo rõ `Máy in tem lỗi`
  - Cho phép in lại tem theo từng món hoặc toàn bộ đơn
  - In lại tem phải có log nếu đơn đã thanh toán

### Luồng in bill

- Input:
  - Thông tin quán
  - Mã hóa đơn
  - Nhân viên
  - Thời gian in
  - Loại đơn
  - Danh sách món
  - Tổng tiền hàng
  - Chiết khấu
  - Tổng cộng
  - Phương thức thanh toán: tiền mặt hoặc QR ngân hàng
  - Điểm tích lũy nếu có
- Output:
  - HTML print preview cho browser fallback
  - ESC/POS payload cho máy in nhiệt
  - Reprint bill khi cần, có log
- Máy in đích:
  - Logical printer `RECEIPT_PRINTER`
  - Là máy in dưới/quầy tính tiền
  - In bill thanh toán, không dùng để dán ly
- Không trộn nhiệm vụ:
  - Tem ly dùng cho vận hành pha chế và giao ly
  - Bill dùng cho thanh toán, đối soát, reprint, audit

### Luồng đồng bộ Google Sheets

- Khi đơn thành công, tạo `sync_job`
- Worker append dòng vào sheet `Orders`
- Worker append dòng chi tiết vào sheet `OrderItems`
- Worker cập nhật sheet tổng hợp nếu cần
- Nếu lỗi mạng:
  - Đánh dấu pending hoặc failed
  - Retry có giới hạn
  - Admin thấy trạng thái sync
  - Không làm mất đơn cục bộ

### Luồng kết ca

- Nhân viên bấm `Kết ca`
- Hệ thống tính tiền kỳ vọng:
  - `expectedCash = openingCash + cashSales - cashRefunds - cashExpenses`
- Nhân viên nhập tiền thực tế trong két
- Hệ thống tính chênh lệch:
  - `cashDelta = countedCash - expectedCash`
- Nếu lệch vượt ngưỡng:
  - Bắt buộc nhập lý do
  - Gửi cảnh báo cho quản lý
  - Khóa kết ca hoặc cần duyệt, tùy cấu hình
- Quản lý xem báo cáo ca

## Domain model ban đầu

### User

- `id`
- `name`
- `phone`
- `passwordHash`
- `role`
- `status`
- `createdAt`
- `updatedAt`

### Role

- `staff`: bán hàng, mở/kết ca của mình
- `shift_lead`: xử lý lỗi ca, hủy đơn trong ca
- `manager`: quản lý menu, nhân viên, báo cáo
- `admin`: cấu hình hệ thống

### ProductCategory

- `id`
- `name`
- `sortOrder`
- `isActive`

### Product

- `id`
- `categoryId`
- `name`
- `description`
- `imageUrl`
- `isRecommended`
- `isActive`
- `sortOrder`

### ProductVariant

- `id`
- `productId`
- `name`
- `sizeCode`
- `price`
- `isDefault`
- `isActive`

### Order

- `id`
- `orderCode`
- `shiftId`
- `staffId`
- `orderType`
- `status`
- `subtotal`
- `discountAmount`
- `totalAmount`
- `paymentStatus`
- `reconciliationStatus`
- `printedAt`
- `createdAt`

### OrderItem

- `id`
- `orderId`
- `productId`
- `variantId`
- `productNameSnapshot`
- `variantNameSnapshot`
- `unitPrice`
- `quantity`
- `lineTotal`
- `note`

### Payment

- `id`
- `orderId`
- `method`
- `amount`
- `receivedAmount`
- `changeAmount`
- `bankCode`
- `bankAccountNoMasked`
- `qrPayload`
- `paidConfirmedBy`
- `paidConfirmedAt`
- `reconciliationStatus`
- `createdAt`

### Receipt

- `id`
- `orderId`
- `receiptNo`
- `printCount`
- `lastPrintedAt`
- `templateVersion`

### PrintDevice

- `id`
- `name`
- `role`
- `connectionType`
- `address`
- `paperWidth`
- `isDefault`
- `isActive`

### PrintJob

- `id`
- `orderId`
- `deviceRole`
- `templateType`
- `status`
- `payloadJson`
- `attemptCount`
- `lastError`
- `createdAt`
- `printedAt`

### CupLabel

- `id`
- `orderId`
- `orderItemId`
- `labelNo`
- `labelTotal`
- `productNameSnapshot`
- `variantNameSnapshot`
- `noteSnapshot`
- `printStatus`
- `printedAt`

### Shift

- `id`
- `staffId`
- `openedAt`
- `closedAt`
- `openingCash`
- `expectedCash`
- `countedCash`
- `cashDelta`
- `deltaReason`
- `managerApprovalStatus`

### CashMovement

- `id`
- `shiftId`
- `type`
- `amount`
- `reason`
- `createdBy`
- `createdAt`

### SyncJob

- `id`
- `target`
- `entityType`
- `entityId`
- `status`
- `attemptCount`
- `lastError`
- `createdAt`
- `updatedAt`

### AuditLog

- `id`
- `actorUserId`
- `action`
- `entityType`
- `entityId`
- `beforeJson`
- `afterJson`
- `ipAddress`
- `createdAt`

## Kiến trúc đề xuất

### Apps

- `apps/pos`
  - Màn hình nhân viên bán hàng
  - Tối ưu thao tác cảm ứng hoặc chuột nhanh
  - Có chế độ offline queue nhẹ nếu cần
- `apps/admin`
  - Clone khung giao diện từ `satnaing/shadcn-admin`
  - Custom theo nghiệp vụ A MEO
  - Không chứa business authority
- `apps/api`
  - API server
  - Auth, order, shift, report, sync, print config
  - Tính toán tiền và cảnh báo
- `packages/shared`
  - Kiểu dữ liệu chung
  - Constants chung
  - Zod schemas có thể chia sẻ nếu phù hợp
- `packages/ui`
  - Component UI dùng chung nếu POS và admin cùng stack

### Backend modules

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
- `exports`
- `reports`
- `settings`
- `audit`

### Storage

- Database chính:
  - Chọn PostgreSQL cho MVP và production
  - Không dùng MongoDB làm database chính vì nghiệp vụ có order, payment, shift, cash, audit, reconciliation và báo cáo dạng quan hệ
  - SQLite chỉ dùng nếu cần demo cục bộ rất ngắn, không dùng làm hướng triển khai chính
- Google Sheets:
  - Là bản sao báo cáo và backup vận hành
  - Không phải source of truth duy nhất
- Local browser storage:
  - Chỉ dùng cache menu hoặc queue tạm
  - Không dùng làm dữ liệu chính

### Tích hợp máy in

- Ưu tiên ESC/POS cho máy in nhiệt
- Có fallback browser print
- Template bill phải test với khổ giấy thật:
  - 58mm
  - 80mm
- Cần chức năng in lại bill có log
- Phân vai máy in:
  - `CUP_LABEL_PRINTER`: in tem ly, một tem cho mỗi ly
  - `RECEIPT_PRINTER`: in bill tính tiền
- Phương án web kết nối máy in:
  - Browser print fallback:
    - Dễ làm nhất
    - Dùng `window.print()` hoặc iframe print riêng cho bill/tem
    - Nhược điểm là có hộp thoại in, khó tự động chọn đúng máy nếu trình duyệt không được cấu hình kiosk
  - Máy in LAN:
    - Backend hoặc local print agent gửi ESC/POS qua TCP/IP, thường cổng `9100`
    - Phù hợp nếu máy in bill/tem có cổng LAN và cùng mạng nội bộ
  - Máy in USB qua Windows:
    - Web app trong browser không nên điều khiển USB tùy ý vì bị chặn bảo mật
    - Cần local print agent chạy trên máy POS để nhận print job từ web/API rồi gửi tới Windows printer hoặc ESC/POS USB
  - WebUSB/WebSerial:
    - Có thể dùng trên Chrome với thiết bị hỗ trợ
    - Cần thao tác cấp quyền thiết bị
    - Không nên chọn làm đường chính nếu quán cần ổn định hằng ngày
  - Kiosk/local agent đề xuất:
    - POS web gọi API `POST /print-jobs`
    - Local print agent trên máy bán hàng poll hoặc nhận job realtime
    - Agent route job tới đúng printer role
    - Dễ kiểm soát retry, trạng thái lỗi, chọn máy mặc định và in im lặng
- Cấu hình cần có trong admin:
  - Tên máy in tem ly
  - Tên máy in bill
  - Loại kết nối: browser, Windows driver, USB ESC/POS, LAN ESC/POS
  - Khổ giấy bill: 58mm hoặc 80mm
  - Khổ tem ly
  - Tự in tem khi đơn mang đi
  - Tự in bill sau thanh toán
  - Cho phép in lại tem/bill theo quyền

## Thiết kế màn hình POS

### Layout chính

- Cột trái: nhóm món
- Vùng giữa: lưới món
- Cột phải: giỏ hàng
- Thanh dưới hoặc header: trạng thái ca, nhân viên, máy in, sync

### Controls cần có

- Search món
- Filter nhóm món
- Button món lớn, dễ bấm
- Stepper số lượng
- Option size
- Note món
- Discount guarded theo quyền
- Confirm order
- Print cup labels
- Print bill
- End shift

### Trạng thái bắt buộc

- Chưa mở ca
- Đang mở ca
- Đang mất kết nối mạng
- Máy in lỗi
- Máy in tem ly lỗi
- Máy in bill lỗi
- Google Sheets pending sync
- Đơn đang xử lý
- In thất bại
- Sync thất bại nhưng đơn đã lưu local/server

## Thiết kế admin

### Nền giao diện

- Dựa trên `satnaing/shadcn-admin`
- Sidebar rõ ràng
- Header có search command
- Data table có filter, sort, pagination
- Detail sheet hoặc page detail cho bản ghi quan trọng
- Dark mode giữ được nhưng không ưu tiên hơn vận hành ban ngày

### Menu admin đề xuất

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
- Mẫu in tem ly
- Cài đặt
- Audit log

### Dashboard metrics

- Doanh thu hôm nay
- Số hóa đơn
- Giá trị trung bình mỗi hóa đơn
- Tiền mặt kỳ vọng
- Tiền mặt thực đếm
- Doanh thu QR ngân hàng
- Doanh thu đã đối soát
- Doanh thu chưa đối soát
- Lệch tiền
- Đơn sync pending
- Top món bán chạy
- Nhân viên đang mở ca

## Google Sheets design

### Sheet thật đang nhắm tới

- URL người dùng cung cấp ngày 10/05/2026:
  - `https://docs.google.com/spreadsheets/d/1_ShlULkYPv997tdFuoVIn3QPgNTdXiOrqzRPaK0z7Kk/edit?gid=0#gid=0`
- `spreadsheetId`:
  - `1_ShlULkYPv997tdFuoVIn3QPgNTdXiOrqzRPaK0z7Kk`
- Trạng thái kiểm tra từ máy hiện tại:
  - Lần 1 export CSV public trả `401 Unauthorized` khi sheet chưa mở quyền
  - Sau khi mở link sharing, export CSV public trả `200 OK`
  - Sheet hiện đang trống nên CSV length bằng `0`
  - Google Sheets API `values.get` không credential trả `403 Forbidden`
  - Google Sheets API `values.append` không credential trả `401 Unauthorized`
  - Kết luận: đọc public bằng CSV đã được; ghi qua API vẫn cần service account hoặc OAuth

### Kết nối Google Sheets API

- API dùng:
  - Service endpoint: `https://sheets.googleapis.com`
  - Discovery: `https://sheets.googleapis.com/$discovery/rest?version=v4`
  - Append values: `POST /v4/spreadsheets/{spreadsheetId}/values/{range}:append`
  - Read values: `GET /v4/spreadsheets/{spreadsheetId}/values/{range}`
  - Batch update values: `POST /v4/spreadsheets/{spreadsheetId}/values:batchUpdate`
- Cách connect đề xuất cho quán:
  - Tạo Google Cloud project
  - Enable Google Sheets API
  - Tạo service account
  - Tải JSON credential về máy server/POS
  - Share file Google Sheet cho email service account với quyền Editor
  - Set env:
    - `GOOGLE_SHEETS_ENABLED=true`
    - `GOOGLE_SHEETS_SPREADSHEET_ID=1_ShlULkYPv997tdFuoVIn3QPgNTdXiOrqzRPaK0z7Kk`
    - `GOOGLE_APPLICATION_CREDENTIALS=C:\path\to\service-account.json`
- Scope tối thiểu:
  - `https://www.googleapis.com/auth/spreadsheets`
- Ghi dữ liệu:
  - Dùng `values.append`
  - `valueInputOption=USER_ENTERED` nếu muốn Google Sheets hiểu ngày/tiền
  - `insertDataOption=INSERT_ROWS` để không đè dòng cũ
  - Không cho frontend gọi Sheets trực tiếp; backend tạo `sync_job` rồi worker append
- Phương án thay thế bằng Apps Script:
  - Tạo Apps Script gắn với spreadsheet hoặc script độc lập
  - Viết `doPost(e)` để nhận JSON order từ POS/API
  - Apps Script dùng `SpreadsheetApp.openById(spreadsheetId)` và `appendRow` hoặc `setValues`
  - Deploy dạng Web app
  - Execute as: Me
  - Who has access: Anyone hoặc Anyone with Google account, tùy bảo mật của quán
  - POS/API gọi URL `/exec` của Apps Script thay vì gọi Google Sheets API trực tiếp
  - Ưu điểm:
    - Không cần giữ service account JSON trong app POS
    - Dễ test nhanh, hợp MVP nhỏ
    - Chủ Google account đang mở script là người ghi vào sheet
  - Nhược điểm:
    - Vẫn cần bảo mật bằng secret token trong request body hoặc header
    - Khó kiểm soát version và logging hơn backend chuẩn
    - Có quota/thời gian chạy của Apps Script
    - Không nên để frontend public gọi thẳng không token vì ai biết URL cũng có thể ghi rác
  - Cách dùng an toàn hơn:
    - Backend vẫn tạo `sync_job`
    - Worker backend gọi Apps Script webhook kèm `secret`
    - Apps Script kiểm tra `secret` trước khi append
    - Nếu lỗi, backend retry như Google Sheets API
- Đọc dữ liệu:
  - Dùng `values.get` hoặc `values.batchGet` cho health check, config nhẹ, hoặc đối soát
  - Không đọc sheet để tính tổng tiền đơn; database/API mới là source of truth
- Lỗi và retry:
  - `401/403`: credential sai hoặc chưa share sheet cho service account
  - `404`: sai `spreadsheetId` hoặc service account không thấy file
  - `429/5xx`: retry có backoff
  - Khi sync lỗi, đơn vẫn phải lưu database và hiển thị `sync pending/failed`

### Sheet `Orders`

- `orderCode`
- `createdAt`
- `staffName`
- `shiftCode`
- `orderType`
- `subtotal`
- `discountAmount`
- `totalAmount`
- `paymentMethod`
- `paymentStatus`
- `reconciliationStatus`
- `syncStatus`

### Sheet `OrderItems`

- `orderCode`
- `productName`
- `variantName`
- `unitPrice`
- `quantity`
- `lineTotal`
- `note`

### Sheet `Shifts`

- `shiftCode`
- `staffName`
- `openedAt`
- `closedAt`
- `openingCash`
- `cashSales`
- `expectedCash`
- `countedCash`
- `cashDelta`
- `deltaReason`
- `approvalStatus`

### Sheet `CashMovements`

- `shiftCode`
- `type`
- `amount`
- `reason`
- `createdBy`
- `createdAt`

### Sheet `ReportsDaily`

- `businessDate`
- `grossSales`
- `discountTotal`
- `netSales`
- `cashSales`
- `bankQrSales`
- `orderCount`
- `cancelledOrderCount`
- `syncGeneratedAt`

### Sheet `TaxExport`

- `businessDate`
- `receiptNo`
- `orderCode`
- `customerName`
- `buyerTaxCode`
- `netAmount`
- `vatRate`
- `vatAmount`
- `grossAmount`
- `paymentMethod`
- `evidenceRef`
- `note`

### Sheet `PaymentReconciliation`

- `businessDate`
- `orderCode`
- `paymentMethod`
- `expectedAmount`
- `receivedAmount`
- `bankCode`
- `bankTxnRef`
- `reconciliationStatus`
- `checkedBy`
- `checkedAt`

## Báo cáo, Excel và chứng từ

### Mục tiêu

- Google Sheets là bản sao vận hành để quản lý dễ xem và xuất Excel
- Database/API vẫn là nguồn sự thật chính
- Sheet phục vụ:
  - Báo cáo doanh thu ngày/ca
  - Đối soát tiền mặt và QR ngân hàng
  - Xuất Excel cho kế toán
  - Chuẩn bị chứng từ nội bộ
  - Chuẩn bị dữ liệu quyết toán thuế khi kế toán yêu cầu

### Nguyên tắc chứng từ

- Không sửa dòng lịch sử đã sync nếu không có audit
- Nếu hủy đơn sau khi sync, ghi dòng điều chỉnh hoặc trạng thái hủy, không xóa dòng cũ
- Mã hóa đơn, mã đơn, thời gian, nhân viên, phương thức thanh toán phải nhất quán giữa DB, bill và sheet
- Chứng từ in lại phải có `printCount` và audit log
- QR ngân hàng cần phân biệt:
  - POS ghi nhận nhân viên xác nhận đã thu
  - Đối soát cuối ngày xác nhận tiền đã vào tài khoản

### Export Excel

- Admin có nút export theo ngày hoặc khoảng ngày
- File export lấy từ database hoặc từ sheet đã reconcile, không lấy từ trạng thái POS cache
- Các export tối thiểu:
  - Doanh thu theo ngày
  - Doanh thu theo ca
  - Chi tiết hóa đơn
  - Chi tiết món bán
  - Thanh toán tiền mặt/QR
  - Lệch tiền cuối ca
  - Dữ liệu tax/kế toán
- Cột tiền dùng số nguyên VND, không lưu text có dấu phẩy làm nguồn tính toán

## Chống gian lận và kiểm soát rủi ro

### Nguyên tắc

- Không cho sửa đơn âm thầm
- Không xóa đơn vật lý khỏi hệ thống
- Hủy đơn phải có lý do
- In lại bill phải có log
- Xác nhận thanh toán QR phải có người xác nhận và thời điểm xác nhận
- Đối soát QR cuối ngày phải tách khỏi thao tác bán hàng
- Chiết khấu cần quyền
- Kết ca lệch tiền cần cảnh báo
- Google Sheets chỉ nhận append hoặc bản ghi có audit

### Cảnh báo cần có

- Lệch tiền vượt ngưỡng
- Nhiều đơn hủy trong một ca
- Nhiều lần in lại bill
- Đồng bộ Google Sheets lỗi lâu
- Nhân viên mở ca nhưng không kết ca
- Có cash movement thủ công lớn
- Doanh thu QR chưa đối soát cuối ngày
- Số tiền QR nhân viên xác nhận khác số tiền order

### Audit actions

- `LOGIN`
- `OPEN_SHIFT`
- `CLOSE_SHIFT`
- `CREATE_ORDER`
- `CANCEL_ORDER`
- `REPRINT_RECEIPT`
- `PRINT_CUP_LABEL`
- `REPRINT_CUP_LABEL`
- `APPLY_DISCOUNT`
- `CONFIRM_BANK_QR_PAYMENT`
- `RECONCILE_BANK_QR_PAYMENT`
- `CREATE_CASH_MOVEMENT`
- `UPDATE_PRODUCT_PRICE`
- `UPDATE_GOOGLE_SHEET_CONFIG`

## Folder design roadmap

### File hiện tại

- `design/00-system-overview-markmap.md`
  - Bản đồ tổng quan để Markmap
  - Chốt phạm vi trước khi scaffold code

### File nên tạo tiếp theo

- `design/01-product-requirements.md`
  - User stories và acceptance criteria
- `design/02-architecture.md`
  - App boundaries, backend modules, deployment shape
- `design/03-data-model.md`
  - Entity, relation, enum, validation
- `design/04-pos-flow.md`
  - Chi tiết luồng bán hàng và kết ca
- `design/05-printing.md`
  - Template bill, ESC/POS, browser fallback
- `design/06-google-sheets-sync.md`
  - Apps Script bridge, sheet schema, retry, reconciliation, Excel export
- `design/07-admin-ui.md`
  - shadcn-admin customization plan
- `design/08-security-audit-hooks.md`
  - Role, audit, hook guard, anti-fraud rules
- `design/09-implementation-plan.md`
  - Phase build theo tuần hoặc theo milestone
- `design/10-system-design-review.md`
  - Review rủi ro, gate trước khi code, thứ tự slice triển khai

## Skill và hook nên dựng sau

### Repo-local skills

- `.agents/skills/sy-huan-workflow-router/SKILL.md`
  - Chọn đúng luồng: design, POS, admin, API, printing, sync, verify
- `.agents/skills/sy-huan-pos-design/SKILL.md`
  - Chuẩn thiết kế POS thao tác nhanh
- `.agents/skills/sy-huan-admin-ui/SKILL.md`
  - Quy tắc custom shadcn-admin cho admin A MEO
- `.agents/skills/sy-huan-printing/SKILL.md`
  - Quy tắc bill nhiệt, ESC/POS, test máy in
- `.agents/skills/sy-huan-google-sheets-sync/SKILL.md`
  - Quy tắc append, retry, reconcile
- `.agents/skills/sy-huan-quality-gate/SKILL.md`
  - Checklist verify theo phạm vi thay đổi

### Hooks nên học từ PMTL

- `SessionStart`
  - Nạp context repo ngắn
  - Nhắc đọc `AGENTS.md` và design canon
- `PreToolUse`
  - Chặn lệnh nguy hiểm
  - Chặn đọc secret
  - Nhắc không chạy destructive git
- `PostToolUse`
  - Sau khi edit: nhắc chạy format hoặc check phù hợp
  - Sau bash: nhắc xem lỗi thật, không đoán
- `Stop`
  - Chặn kết thúc khi còn thiếu verify hoặc file design chưa cập nhật

### Hook scripts đề xuất

- `.claude/hooks/session-context.js`
- `.claude/hooks/block-dangerous-bash.js`
- `.claude/hooks/post-edit-context.js`
- `.claude/hooks/post-bash-verify.js`
- `.claude/hooks/stop-guard.js`

## Milestones triển khai

### Phase 0 - Design lock

- Chốt file Markmap tổng quan
- Chốt data model
- Chốt bill template
- Chốt mẫu tem ly
- Chốt sheet schema
- Chốt tech stack

### Phase 1 - POS MVP

- Login nhân viên
- Mở ca
- Menu seed từ ảnh hiện có
- Tạo order
- Tính tổng tiền
- In tem ly browser fallback
- In bill browser fallback
- Lưu database

### Phase 2 - Google Sheets và kết ca

- Sync Orders
- Sync OrderItems
- Sync Payments và QR reconciliation
- Apps Script bridge production hardening
- Mở ca và kết ca
- Cảnh báo lệch tiền
- Report ca
- Excel export cho báo cáo/chứng từ

### Phase 3 - Admin custom

- Scaffold từ shadcn-admin
- Dashboard vận hành
- Product management
- Staff management
- Shift management
- Sync status
- Audit log

### Phase 4 - Printer thật và hardening

- ESC/POS adapter
- Local print agent hoặc LAN print route
- Mapping `CUP_LABEL_PRINTER` và `RECEIPT_PRINTER`
- Test máy in thật
- Reprint bill và tem ly có audit
- Offline/retry queue
- Role guard
- Backup và restore

## Quyết định cần chốt

### Tech stack

- POS và admin cùng React/Vite hay tách Next.js
- Backend chọn NestJS + TypeScript
- ORM/query layer chọn Prisma cho MVP
- Database chọn PostgreSQL
- MongoDB không dùng làm primary database; chỉ cân nhắc phụ sau này cho telemetry/search/raw webhook nếu thật sự cần
- Deploy local tại quán hay cloud
- Máy in kết nối USB, LAN, Bluetooth hay qua browser
- Có cần local print agent để web in im lặng và chọn đúng máy không

### Máy in

- Máy in tem ly là máy in decal hay máy in nhiệt thường
- Tem ly cần khổ bao nhiêu
- Tem ly có cần mã đơn, số ly `1/5`, ghi chú đường đá không
- Đơn dùng tại quán có in tem ly không hay chỉ đơn mang đi
- Khi order nhiều số lượng, in theo từng ly hay gom theo món
- Máy in bill dùng khổ 58mm hay 80mm
- Hai máy in cùng một máy tính Windows hay mỗi máy một mạng LAN riêng
- Khi một máy in lỗi, có cho hoàn tất thanh toán không hay bắt buộc in xong

### Nghiệp vụ tiền

- Có nhận chuyển khoản không
- Có phân biệt tiền mặt và QR không
- QR chỉ là QR tĩnh tài khoản hay QR động theo số tiền đơn
- Có cần nhập mã giao dịch ngân hàng khi xác nhận QR không
- Ai được xác nhận QR đã thanh toán
- Ai được đối soát QR cuối ngày
- Có trả lại tiền thừa không
- Có hủy đơn sau khi in không
- Ai được duyệt lệch tiền

### Báo cáo và thuế

- Cần mẫu Excel kế toán đang dùng không
- Quán có xuất hóa đơn VAT không hay chỉ chứng từ nội bộ
- Cần lưu mã số thuế người mua không
- Dữ liệu quyết toán thuế cần theo ngày, tháng hay quý
- Báo cáo lấy từ database chính hay từ Google Sheets đã sync

### Menu

- Hai cột giá trên menu là size hay biến thể khác
- Món nào có topping
- Có combo không
- Có tích điểm thật không hay chỉ hiển thị tạm
