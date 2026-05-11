# apps/pos Constitution

## Scope

- `apps/pos` is the staff-facing point-of-sale UI.
- It must be fast for real counter work: order entry, payment, printing, shift control.

## Primary Flow

1. Staff login.
2. Open shift.
3. Enter opening cash.
4. Take order.
5. Select products, variants, quantities, notes.
6. Confirm payment.
7. Print receipt.
8. Sync order to backend and Google Sheets job queue.
9. Close shift.
10. Count cash and handle delta warning.

## UI Rules

- First screen should be the usable POS surface after login/open shift.
- Use stable dimensions for product grid, category rail, cart, totals, and action buttons.
- Always show staff, shift state, printer state, sync state, and current order total.
- Make product buttons touch/click friendly.
- Print preview must remain readable at 58mm and 80mm receipt widths.

## Authority Rules

- POS may calculate previews for speed, but backend decides final totals.
- POS must not silently edit paid orders.
- Reprint, cancel, discount, and cash movement actions need backend permission and audit.

## Verification

- Run `pnpm --filter @sy-huan/pos typecheck` after POS code changes when the package exists.
- Use browser verification for selling flow and print preview.
