import { Inject, Injectable } from "@nestjs/common";
import { AuditAction, OrderStatus, OrderType, PaymentMethod, PaymentStatus, ReconciliationStatus, SyncJobStatus } from "@prisma/client";
import { CreateOrderDraft } from "@sy-huan/shared";
import { AuditService } from "../audit/audit.service";
import { GoogleSheetsSyncService } from "../google-sheets-sync/google-sheets-sync.service";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class OrdersService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(AuditService) private readonly audit: AuditService,
    @Inject(GoogleSheetsSyncService) private readonly sync: GoogleSheetsSyncService,
  ) {}

  async listRecent(filter: { paymentMethod?: PaymentMethod; businessDate?: "today" } = {}) {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const tomorrowStart = new Date(todayStart);
    tomorrowStart.setDate(tomorrowStart.getDate() + 1);
    const orders = await this.prisma.order.findMany({
      where: {
        ...(filter.paymentMethod ? { payments: { some: { method: filter.paymentMethod } } } : {}),
        ...(filter.businessDate === "today" ? { createdAt: { gte: todayStart, lt: tomorrowStart } } : {}),
      },
      take: 100,
      orderBy: { createdAt: "desc" },
      include: {
        staff: { select: { id: true, displayName: true, username: true, role: true, active: true } },
        shift: { include: { staff: { select: { id: true, displayName: true, username: true, role: true, active: true } } } },
        items: { include: { product: { select: { id: true, name: true, imageUrl: true, printCupLabel: true } } } },
        payments: true,
        receipts: true,
        cupLabels: { orderBy: { labelNo: "asc" } },
        syncJobs: { orderBy: { createdAt: "desc" }, take: 1, select: { id: true, eventType: true, targetSheet: true, idempotencyKey: true, status: true, attemptCount: true, lastError: true, syncedAt: true, createdAt: true, updatedAt: true } },
      },
    });
    return orders.map((order) => this.withCupLabelPlan(order));
  }


  async cancelOrder(id: string, input: { reason?: string }) {
    const order = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.order.findUniqueOrThrow({
        where: { id },
        include: { items: true, payments: true, shift: { include: { staff: true } } },
      });
      if (existing.status === OrderStatus.cancelled) return existing;

      const paidPayment = existing.payments.find((payment) => payment.status === PaymentStatus.paid) ?? existing.payments[0];
      if (existing.status === OrderStatus.paid && paidPayment) {
        await tx.shift.update({
          where: { id: existing.shiftId },
          data: paidPayment.method === PaymentMethod.cash
            ? { cashSalesVnd: { decrement: existing.totalAmountVnd }, expectedCashVnd: { decrement: existing.totalAmountVnd } }
            : { bankQrSalesVnd: { decrement: existing.totalAmountVnd } },
        });
        await tx.payment.updateMany({ where: { orderId: id, status: PaymentStatus.paid }, data: { status: PaymentStatus.refunded } });
      }

      await tx.order.update({
        where: { id },
        data: { status: OrderStatus.cancelled, cancelReason: input.reason, cancelledAt: new Date() },
      });
      await tx.auditLog.create({
        data: { actorId: existing.staffId, action: AuditAction.order_cancel, entityType: "Order", entityId: id, reason: input.reason },
      });
      return tx.order.findUniqueOrThrow({ where: { id }, include: { items: true, payments: true, shift: { include: { staff: true } } } });
    });
    await this.sync.enqueueOrderCancelled(order);
    return order;
  }

  async reprintOrder(id: string, input: { reason?: string }) {
    const order = await this.prisma.order.findUniqueOrThrow({ where: { id }, include: { receipts: { orderBy: { createdAt: "desc" }, take: 1 } } });
    const currentReceipt = order.receipts[0];
    const receipt = currentReceipt
      ? await this.prisma.receipt.update({ where: { id: currentReceipt.id }, data: { reprintCount: { increment: 1 }, printedAt: new Date() } })
      : await this.prisma.receipt.create({ data: { orderId: id, receiptNo: order.receiptNo, reprintCount: 1, printedAt: new Date() } });
    await this.audit.record({ action: AuditAction.receipt_reprint, entityType: "Order", entityId: id, actorId: order.staffId, reason: input.reason, metadata: { receiptId: receipt.id } });
    return receipt;
  }

  async reconcileQr(id: string, input: { status: "matched" | "mismatch" | "needs_review"; reason?: string }) {
    const order = await this.prisma.order.findUniqueOrThrow({ where: { id }, include: { payments: true } });
    await this.prisma.payment.updateMany({
      where: { orderId: id, method: "bank_qr" },
      data: { reconciliationStatus: input.status === "needs_review" ? ReconciliationStatus.needs_review : input.status },
    });
    await this.audit.record({ action: AuditAction.qr_reconcile, entityType: "Order", entityId: id, actorId: order.staffId, reason: input.reason });
    return this.prisma.order.findUnique({ where: { id }, include: { payments: true } });
  }

  syncStatusFromJobs(jobs: Array<{ status: SyncJobStatus }>) {
    const status = jobs[0]?.status;
    if (status === SyncJobStatus.succeeded) return "synced";
    if (status === SyncJobStatus.failed || status === SyncJobStatus.blocked) return "failed";
    return "pending";
  }

  private cupLabelPlan(order: {
    orderType: OrderType;
    items: Array<{
      id: string;
      quantity: number;
      productNameSnapshot: string;
      variantNameSnapshot: string;
      note: string;
      product?: { printCupLabel: boolean } | null;
    }>;
    cupLabels?: Array<{ id: string; orderItemId: string; labelNo: number; totalLabels: number; textSnapshot: string; printedAt: Date | null }>;
  }) {
    const labelableItems = order.items.filter((item) => item.product?.printCupLabel !== false);
    const totalCups = labelableItems.reduce((sum, item) => sum + item.quantity, 0);
    const shouldPrint = order.orderType === OrderType.takeaway && totalCups > 1;
    const reason = shouldPrint
      ? `Đơn mang về có ${totalCups} ly, cần in tem dán ly.`
      : order.orderType !== OrderType.takeaway
        ? "Đơn dùng tại quán, không in tem ly."
        : "Đơn mang về chỉ 1 ly, không cần in tem dán."
    return {
      shouldPrint,
      totalLabels: shouldPrint ? totalCups : 0,
      reason,
      labels: (order.cupLabels ?? []).map((label) => ({
        id: label.id,
        orderItemId: label.orderItemId,
        labelNo: label.labelNo,
        totalLabels: label.totalLabels,
        text: label.textSnapshot,
        printedAt: label.printedAt,
      })),
    };
  }

  private withCupLabelPlan<T extends { orderType: OrderType; items: Array<{ id: string; quantity: number; productNameSnapshot: string; variantNameSnapshot: string; note: string; product?: { printCupLabel: boolean } | null }>; cupLabels?: Array<{ id: string; orderItemId: string; labelNo: number; totalLabels: number; textSnapshot: string; printedAt: Date | null }> }>(order: T) {
    return { ...order, cupLabelPlan: this.cupLabelPlan(order) };
  }

  async createOrder(input: CreateOrderDraft) {
    const variants = await this.prisma.productVariant.findMany({
      where: { id: { in: input.items.map((item) => item.variantId).filter((id): id is string => Boolean(id)) } },
      include: { product: true },
    });
    const variantById = new Map(variants.map((variant) => [variant.id, variant]));
    const lines = input.items.map((item) => {
      const variant = item.variantId ? variantById.get(item.variantId) : undefined;
      if (!variant) throw new Error(`Missing product variant ${item.variantId ?? item.productId}`);
      const lineTotalVnd = variant.priceVnd * item.quantity;
      return { item, variant, lineTotalVnd };
    });
    const subtotalVnd = lines.reduce((sum, line) => sum + line.lineTotalVnd, 0);
    const totalAmountVnd = Math.max(0, subtotalVnd - input.discountAmount);
    const now = new Date();
    const orderCode = `HD${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}${String(now.getTime()).slice(-5)}`;

    const order = await this.prisma.$transaction(async (tx) => {
      const shift = await tx.shift.findUniqueOrThrow({ where: { id: input.shiftId }, include: { staff: true } });
      const totalLabelCups = input.orderType === OrderType.takeaway
        ? lines.filter((line) => line.variant.product.printCupLabel).reduce((sum, line) => sum + line.item.quantity, 0)
        : 0;
      const shouldPrintCupLabels = totalLabelCups > 1;
      let nextLabelNo = 1;

      const created = await tx.order.create({
        data: {
          orderCode,
          receiptNo: orderCode,
          shiftId: shift.id,
          staffId: shift.staffId,
          orderType: input.orderType,
          status: OrderStatus.paid,
          subtotalVnd,
          discountAmountVnd: input.discountAmount,
          totalAmountVnd,
          items: {
            create: lines.map(({ item, variant, lineTotalVnd }) => ({
              productId: variant.productId,
              variantId: variant.id,
              productNameSnapshot: variant.product.name,
              variantNameSnapshot: variant.name,
              unitPriceVnd: variant.priceVnd,
              quantity: item.quantity,
              lineTotalVnd,
              note: item.note ?? "",
            })),
          },
          payments: {
            create: {
              method: input.paymentMethod,
              status: PaymentStatus.paid,
              amountVnd: totalAmountVnd,
              reconciliationStatus: input.paymentMethod === "bank_qr" ? ReconciliationStatus.pending : ReconciliationStatus.matched,
              paidConfirmedById: shift.staffId,
              paidConfirmedAt: now,
            },
          },
          receipts: { create: { receiptNo: orderCode } },
        },
        include: { items: { include: { product: true } }, payments: true, shift: { include: { staff: true } } },
      });

      if (shouldPrintCupLabels) {
        const createdItemByVariant = new Map(created.items.map((item) => [item.variantId, item]));
        const labelRows = lines.flatMap(({ item, variant }) => {
          if (!variant.product.printCupLabel) return [];
          const orderItem = createdItemByVariant.get(variant.id);
          if (!orderItem) return [];
          return Array.from({ length: item.quantity }, () => {
            const labelNo = nextLabelNo++;
            return {
              orderId: created.id,
              orderItemId: orderItem.id,
              labelNo,
              totalLabels: totalLabelCups,
              textSnapshot: `${variant.product.name}${variant.name ? ` ${variant.name}` : ""}${item.note ? ` - ${item.note}` : ""}`,
            };
          });
        });
        await tx.cupLabel.createMany({ data: labelRows });
        const cupLabelDevice = await tx.printDevice.findUnique({ where: { role: "cup_label" } });
        await tx.printJob.create({
          data: {
            orderId: created.id,
            deviceId: cupLabelDevice?.id,
            kind: "cup_label",
            payloadJson: { orderCode, totalLabels: totalLabelCups, labels: labelRows, rule: "takeaway_and_more_than_one_cup" },
          },
        });
      }

      await tx.shift.update({
        where: { id: shift.id },
        data: input.paymentMethod === "cash"
          ? { cashSalesVnd: { increment: totalAmountVnd }, expectedCashVnd: { increment: totalAmountVnd } }
          : { bankQrSalesVnd: { increment: totalAmountVnd } },
      });

      await tx.auditLog.create({
        data: { actorId: shift.staffId, action: AuditAction.order_create, entityType: "Order", entityId: created.id },
      });

      return created;
    });

    await this.sync.enqueueOrderCreated(order);
    if (input.paymentMethod === "bank_qr") {
      await this.audit.record({ action: AuditAction.qr_confirm, entityType: "Order", entityId: order.id, actorId: order.staffId });
    }
    return order;
  }
}



