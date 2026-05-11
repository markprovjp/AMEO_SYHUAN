import { z } from "zod";

export const roles = ["staff", "shift_lead", "manager", "admin"] as const;
export const orderTypes = ["takeaway", "dine_in"] as const;
export const orderStatuses = ["draft", "confirmed", "paid", "cancelled"] as const;
export const paymentMethods = ["cash", "bank_qr"] as const;
export const paymentStatuses = ["pending", "paid", "failed", "refunded"] as const;
export const reconciliationStatuses = ["pending", "matched", "mismatch", "needs_review"] as const;
export const syncJobStatuses = ["pending", "running", "succeeded", "failed", "blocked"] as const;
export const printJobStatuses = ["pending", "printed", "failed", "cancelled"] as const;
export const auditActions = [
  "login",
  "shift_open",
  "shift_close",
  "order_create",
  "order_cancel",
  "discount_apply",
  "receipt_reprint",
  "cup_label_reprint",
  "qr_confirm",
  "qr_reconcile",
  "price_update",
  "sync_config_update",
  "cash_movement",
] as const;

export type Role = (typeof roles)[number];
export type OrderType = (typeof orderTypes)[number];
export type OrderStatus = (typeof orderStatuses)[number];
export type PaymentMethod = (typeof paymentMethods)[number];
export type PaymentStatus = (typeof paymentStatuses)[number];
export type ReconciliationStatus = (typeof reconciliationStatuses)[number];
export type SyncJobStatus = (typeof syncJobStatuses)[number];
export type PrintJobStatus = (typeof printJobStatuses)[number];
export type AuditAction = (typeof auditActions)[number];

export const moneyVndSchema = z.number().int().min(0);

export const orderItemDraftSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().min(1).optional(),
  quantity: z.number().int().min(1),
  note: z.string().max(200).optional(),
});

export const createOrderDraftSchema = z.object({
  shiftId: z.string().min(1),
  orderType: z.enum(orderTypes),
  items: z.array(orderItemDraftSchema).min(1),
  paymentMethod: z.enum(paymentMethods),
  discountAmount: moneyVndSchema.default(0),
});

export const googleSheetsOrderItemSchema = z.object({
  productName: z.string(),
  variantName: z.string().optional().default(""),
  unitPrice: moneyVndSchema,
  quantity: z.number().int().min(1),
  lineTotal: moneyVndSchema,
  note: z.string().optional().default(""),
});

export const googleSheetsSyncPayloadSchema = z.object({
  secret: z.string().min(1).optional(),
  eventType: z.string().min(1),
  idempotencyKey: z.string().min(1),
  order: z.object({
    orderCode: z.string(),
    receiptNo: z.string(),
    createdAt: z.string(),
    businessDate: z.string(),
    staffName: z.string(),
    shiftCode: z.string(),
    orderType: z.string(),
    subtotal: moneyVndSchema,
    discountAmount: moneyVndSchema,
    totalAmount: moneyVndSchema,
    paymentMethod: z.enum(paymentMethods),
    paymentStatus: z.enum(paymentStatuses),
    reconciliationStatus: z.enum(reconciliationStatuses),
  }),
  items: z.array(googleSheetsOrderItemSchema),
  payment: z.object({
    method: z.enum(paymentMethods),
    amount: moneyVndSchema,
    receivedAmount: moneyVndSchema.optional(),
    changeAmount: moneyVndSchema.optional(),
    bankCode: z.string().optional().default(""),
    bankAccountNoMasked: z.string().optional().default(""),
    bankTxnRef: z.string().optional().default(""),
    paidConfirmedBy: z.string().optional().default(""),
    paidConfirmedAt: z.string().optional().default(""),
    reconciliationStatus: z.enum(reconciliationStatuses),
  }),
});

export type CreateOrderDraft = z.infer<typeof createOrderDraftSchema>;
export type GoogleSheetsSyncPayload = z.infer<typeof googleSheetsSyncPayloadSchema>;

export const sampleMenuSeed = [
  {
    name: "Cà phê máy",
    products: [
      { name: "Americano", variants: [{ name: "M", priceVnd: 20000 }, { name: "L", priceVnd: 25000 }] },
      { name: "Bạc xỉu", variants: [{ name: "M", priceVnd: 22000 }] },
    ],
  },
  {
    name: "Matcha",
    products: [
      { name: "Matcha latte", variants: [{ name: "M", priceVnd: 25000 }, { name: "L", priceVnd: 30000 }] },
    ],
  },
  {
    name: "Trà sữa",
    products: [
      { name: "Trà sữa truyền thống", variants: [{ name: "M", priceVnd: 25000 }, { name: "L", priceVnd: 30000 }] },
    ],
  },
  {
    name: "Trà trái cây",
    products: [
      { name: "Trà đào cam sả", variants: [{ name: "M", priceVnd: 28000 }] },
    ],
  },
  {
    name: "Nước ép",
    products: [
      { name: "Cam vắt", variants: [{ name: "Ly", priceVnd: 20000 }] },
    ],
  },
];

export const formatVnd = (value: number) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 }).format(value);

