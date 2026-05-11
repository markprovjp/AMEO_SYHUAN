# Google Sheets Sync, Apps Script Bridge, Reporting

## Context

- Product: A MEO Tea & Coffee POS/admin.
- Spreadsheet URL: `https://docs.google.com/spreadsheets/d/1_ShlULkYPv997tdFuoVIn3QPgNTdXiOrqzRPaK0z7Kk/edit?usp=sharing`.
- Spreadsheet ID: `1_ShlULkYPv997tdFuoVIn3QPgNTdXiOrqzRPaK0z7Kk`.
- Apps Script deployment ID: `AKfycbw_VB73oA563HOmrKjQ3ANvTZNd1k2z6f2uDcUbaakz1wuZQn4ipbm11t1DZpB9RRWg`.
- Apps Script URL: `https://script.google.com/macros/s/AKfycbw_VB73oA563HOmrKjQ3ANvTZNd1k2z6f2uDcUbaakz1wuZQn4ipbm11t1DZpB9RRWg/exec`.
- Live test on 2026-05-10 succeeded: POST returned `{"ok":true}` and 8 sample orders were visible in tab `Orders`.

## Decision

Use Apps Script bridge for MVP. Keep backend sync-job abstraction so the same code path can later move to Google Sheets API with service account.

Do not let POS browser call the Apps Script URL directly in production. POS sends order to API. API persists to database, creates `sync_job`, and a worker calls Apps Script with a shared secret.

## Why This Is Acceptable

- It is already proven writable from this machine.
- It avoids storing service account JSON in the early local POS build.
- It lets the customer inspect and export Excel immediately.
- It still keeps database/API as source of truth.

## Non-Negotiables

- Google Sheets is not the source of truth.
- Never calculate order totals from Sheet data.
- Never trust frontend totals.
- Never silently drop a failed sync.
- Never expose the Apps Script secret in frontend code.
- Never delete synced accounting rows; mark cancelled or append adjustment rows.

## Data Flow

### Order Success

1. POS submits order draft to API.
2. API validates product IDs, variants, prices, permissions, discount, and shift state.
3. API creates order, order items, payment, receipt, and audit log in DB transaction.
4. API returns final order and print instructions to POS.
5. API creates `sync_job` records:
   - `Orders`
   - `OrderItems`
   - `Payments`
   - `TaxExport` when applicable
6. Sync worker posts to Apps Script.
7. Apps Script validates `secret`, validates required fields, and appends rows.
8. Worker records success/failure and retry metadata.

### Payment QR

1. Server calculates final amount.
2. POS shows bank QR for the exact amount.
3. Staff checks bank app and clicks `Đã nhận QR`.
4. API stores `paymentMethod=bank_qr`, `paidConfirmedBy`, `paidConfirmedAt`, and `reconciliationStatus=pending`.
5. End-of-day admin reconciliation marks bank QR rows `matched`, `mismatch`, or `needs_review`.

## Apps Script Contract

### Request

```json
{
  "secret": "configured-server-secret",
  "eventType": "order.created",
  "idempotencyKey": "order:HD202605100001:v1",
  "order": {
    "orderCode": "HD202605100001",
    "receiptNo": "HD012034",
    "createdAt": "2026-05-10T09:15:00+07:00",
    "businessDate": "2026-05-10",
    "staffName": "Văn Hơn",
    "shiftCode": "CA-20260510-01",
    "orderType": "Mang về",
    "subtotal": 85000,
    "discountAmount": 5000,
    "totalAmount": 80000,
    "paymentMethod": "bank_qr",
    "paymentStatus": "paid",
    "reconciliationStatus": "pending"
  },
  "items": [
    {
      "productName": "Trà sữa truyền thống",
      "variantName": "M",
      "unitPrice": 25000,
      "quantity": 2,
      "lineTotal": 50000,
      "note": "50% đường"
    }
  ],
  "payment": {
    "method": "bank_qr",
    "amount": 80000,
    "bankCode": "",
    "bankAccountNoMasked": "",
    "bankTxnRef": "",
    "paidConfirmedBy": "Văn Hơn",
    "paidConfirmedAt": "2026-05-10T09:16:00+07:00",
    "reconciliationStatus": "pending"
  }
}
```

### Response

```json
{
  "ok": true,
  "idempotencyKey": "order:HD202605100001:v1",
  "appended": {
    "Orders": 1,
    "OrderItems": 1,
    "Payments": 1
  }
}
```

### Error Response

```json
{
  "ok": false,
  "error": "UNAUTHORIZED",
  "message": "Invalid secret"
}
```

## Sheet Schema

### Orders

- `idempotencyKey`
- `businessDate`
- `createdAt`
- `orderCode`
- `receiptNo`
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

### OrderItems

- `idempotencyKey`
- `orderCode`
- `productName`
- `variantName`
- `unitPrice`
- `quantity`
- `lineTotal`
- `note`

### Payments

- `idempotencyKey`
- `businessDate`
- `orderCode`
- `method`
- `amount`
- `receivedAmount`
- `changeAmount`
- `bankCode`
- `bankAccountNoMasked`
- `bankTxnRef`
- `paidConfirmedBy`
- `paidConfirmedAt`
- `reconciliationStatus`

### Shifts

- `shiftCode`
- `staffName`
- `openedAt`
- `closedAt`
- `openingCash`
- `cashSales`
- `bankQrSales`
- `expectedCash`
- `countedCash`
- `cashDelta`
- `deltaReason`
- `approvalStatus`

### CashMovements

- `shiftCode`
- `type`
- `amount`
- `reason`
- `createdBy`
- `createdAt`

### PaymentReconciliation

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

### ReportsDaily

- `businessDate`
- `grossSales`
- `discountTotal`
- `netSales`
- `cashSales`
- `bankQrSales`
- `orderCount`
- `cancelledOrderCount`
- `syncGeneratedAt`

### TaxExport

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

## Idempotency

Apps Script must prevent duplicate append for the same `idempotencyKey`.

MVP approach:

- Maintain a `SyncLedger` tab with `idempotencyKey`, `eventType`, `createdAt`, and `status`.
- On each request, use `LockService`.
- Check `SyncLedger` before append.
- If key exists, return `ok=true` with `duplicate=true` and do not append again.

This protects against worker retries after timeout.

## Retry Policy

- Retry network, `429`, and `5xx` errors.
- Do not retry `401/403` until config changes.
- Backoff: 1 minute, 5 minutes, 15 minutes, 1 hour, then mark failed.
- Admin must show failed sync jobs and allow manual retry.
- Failed sync must not block order creation, payment, or printing.

## Excel And Reporting

### Operational Exports

Admin needs export by date range:

- Orders detail.
- Order items detail.
- Payments by method.
- Shifts and cash deltas.
- QR reconciliation.
- Daily summary.
- Tax/accounting export.

### Tax/Accounting Notes

This system prepares structured data. It does not decide tax treatment by itself.

- Keep VND values as integers.
- Preserve receipt number and order code.
- Preserve cancellation and adjustment evidence.
- Keep customer tax fields optional until real VAT invoice workflow is confirmed.
- If accountant requires a specific Excel template, build export mapping from DB to that template.

## Security

- Store Apps Script URL and secret only in backend env.
- Do not commit `.env`, secrets, or Apps Script secret.
- Rotate secret if URL leaks.
- Prefer POST JSON only.
- Validate all numeric fields server-side.
- Apps Script should reject missing required fields.

## Verification Before Coding

- Append one order successfully to `Orders`.
- Append same `idempotencyKey` twice and confirm no duplicate.
- Send bad secret and confirm reject.
- Simulate timeout/retry and confirm worker does not lose order.
- Confirm QR order lands in `Payments` and `PaymentReconciliation`.
- Export date range to Excel and verify totals match DB.
