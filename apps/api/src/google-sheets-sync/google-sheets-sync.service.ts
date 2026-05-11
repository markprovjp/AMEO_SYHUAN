import { Inject, Injectable, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Payment, Prisma, Shift, SyncJob, SyncJobStatus } from "@prisma/client";
import { GoogleSheetsSyncPayload, googleSheetsSyncPayloadSchema } from "@sy-huan/shared";
import { PrismaService } from "../prisma/prisma.service";

type OrderForSync = {
  id: string;
  orderCode: string;
  receiptNo: string;
  createdAt: Date;
  orderType: "takeaway" | "dine_in";
  subtotalVnd: number;
  discountAmountVnd: number;
  totalAmountVnd: number;
  items: Array<{ productNameSnapshot: string; variantNameSnapshot: string; unitPriceVnd: number; quantity: number; lineTotalVnd: number; note: string }>;
  payments: Payment[];
  shift: Shift & { staff: { displayName: string } };
};

type AppsScriptSuccess = {
  ok: true;
  idempotencyKey?: string;
  duplicate?: boolean;
  appended?: Record<string, number>;
};

type AppsScriptFailure = {
  ok?: false;
  error?: string;
  message?: string;
};

type AppsScriptRequestPayload = GoogleSheetsSyncPayload & { secret: string };

type ProcessResult = {
  processed: number;
  succeeded: number;
  failed: number;
  blocked: number;
  skipped?: string;
};

const RETRY_DELAYS_MS = [60_000, 5 * 60_000, 15 * 60_000, 60 * 60_000];

@Injectable()
export class GoogleSheetsSyncService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(GoogleSheetsSyncService.name);
  private workerTimer: NodeJS.Timeout | undefined;
  private processing = false;

  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(ConfigService) private readonly config: ConfigService,
  ) {}

  onModuleInit() {
    if (!this.isEnabled()) return;
    const intervalMs = this.config.get<number>("GOOGLE_SHEETS_WORKER_INTERVAL_MS") ?? 15_000;
    this.workerTimer = setInterval(() => {
      void this.processPending().catch((error: unknown) => {
        this.logger.error("Google Sheets sync worker failed", error instanceof Error ? error.stack : String(error));
      });
    }, intervalMs);
    this.workerTimer.unref?.();
    void this.processPending().catch((error: unknown) => {
      this.logger.error("Initial Google Sheets sync failed", error instanceof Error ? error.stack : String(error));
    });
  }

  onModuleDestroy() {
    if (this.workerTimer) clearInterval(this.workerTimer);
  }

  listJobs() {
    return this.prisma.syncJob.findMany({
      take: 100,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        orderId: true,
        eventType: true,
        targetSheet: true,
        idempotencyKey: true,
        status: true,
        attemptCount: true,
        nextRunAt: true,
        lastError: true,
        syncedAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async getStatus() {
    const [pendingCount, runningCount, failedCount, blockedCount, lastSucceeded, nextPending] = await Promise.all([
      this.prisma.syncJob.count({ where: { status: SyncJobStatus.pending } }),
      this.prisma.syncJob.count({ where: { status: SyncJobStatus.running } }),
      this.prisma.syncJob.count({ where: { status: SyncJobStatus.failed } }),
      this.prisma.syncJob.count({ where: { status: SyncJobStatus.blocked } }),
      this.prisma.syncJob.findFirst({ where: { status: SyncJobStatus.succeeded, syncedAt: { not: null } }, orderBy: { syncedAt: "desc" }, select: { syncedAt: true } }),
      this.prisma.syncJob.findFirst({ where: { status: SyncJobStatus.pending }, orderBy: { nextRunAt: "asc" }, select: { nextRunAt: true } }),
    ]);

    return {
      enabled: this.isEnabled(),
      mode: this.config.get<string>("GOOGLE_SHEETS_SYNC_MODE") ?? "apps_script",
      spreadsheetId: this.config.get<string>("GOOGLE_SHEETS_SPREADSHEET_ID") ?? "",
      spreadsheetUrl: this.getSpreadsheetUrl(),
      appsScriptConfigured: Boolean(this.config.get<string>("GOOGLE_APPS_SCRIPT_WEB_APP_URL")),
      authConfigured: Boolean(this.config.get<string>("GOOGLE_APPS_SCRIPT_SECRET")),
      workerIntervalMs: this.config.get<number>("GOOGLE_SHEETS_WORKER_INTERVAL_MS") ?? 15_000,
      pendingCount,
      runningCount,
      failedCount,
      blockedCount,
      lastSyncedAt: lastSucceeded?.syncedAt?.toISOString() ?? null,
      nextRunAt: nextPending?.nextRunAt?.toISOString() ?? null,
    };
  }

  retryFailed() {
    return this.prisma.syncJob.updateMany({
      where: { status: { in: [SyncJobStatus.failed, SyncJobStatus.blocked] } },
      data: { status: SyncJobStatus.pending, nextRunAt: new Date(), lastError: Prisma.JsonNull },
    });
  }

  retryOne(id: string) {
    return this.prisma.syncJob.update({
      where: { id },
      data: { status: SyncJobStatus.pending, nextRunAt: new Date(), lastError: Prisma.JsonNull },
    });
  }

  async enqueueOrderCreated(order: OrderForSync) {
    const payload = this.buildOrderPayload(order, "order.created", `order:${order.orderCode}:v1`);
    await this.enqueueOrderPayload(order.id, payload);
    return payload;
  }

  async enqueueOrderCancelled(order: OrderForSync) {
    const payload = this.buildOrderPayload(order, "order.cancelled", `order:${order.orderCode}:cancelled:v1`);
    await this.enqueueOrderPayload(order.id, payload);
    return payload;
  }

  private async enqueueOrderPayload(orderId: string, payload: GoogleSheetsSyncPayload) {
    const existing = await this.prisma.syncJob.findUnique({ where: { idempotencyKey: payload.idempotencyKey } });
    if (!existing) {
      await this.prisma.syncJob.create({
        data: {
          orderId,
          eventType: payload.eventType,
          targetSheet: "Orders",
          idempotencyKey: payload.idempotencyKey,
          payloadJson: payload as Prisma.InputJsonValue,
          nextRunAt: new Date(),
        },
      });
    }
    this.kickWorkerSoon();
  }

  buildOrderCreatedPayload(order: OrderForSync): GoogleSheetsSyncPayload {
    return this.buildOrderPayload(order, "order.created", `order:${order.orderCode}:v1`);
  }

  private buildOrderPayload(order: OrderForSync, eventType: string, idempotencyKey: string): GoogleSheetsSyncPayload {
    const payment = order.payments[0];
    if (!payment) throw new Error("Order has no payment for sync payload");
    const createdAt = order.createdAt.toISOString();
    const businessDate = createdAt.slice(0, 10);
    return googleSheetsSyncPayloadSchema.parse({
      eventType,
      idempotencyKey,
      order: {
        orderCode: order.orderCode,
        receiptNo: order.receiptNo,
        createdAt,
        businessDate,
        staffName: order.shift.staff.displayName,
        shiftCode: order.shift.shiftCode,
        orderType: order.orderType === "takeaway" ? "Mang về" : "Dùng tại quán",
        subtotal: order.subtotalVnd,
        discountAmount: order.discountAmountVnd,
        totalAmount: order.totalAmountVnd,
        paymentMethod: payment.method,
        paymentStatus: payment.status,
        reconciliationStatus: payment.reconciliationStatus,
      },
      items: order.items.map((item) => ({
        productName: item.productNameSnapshot,
        variantName: item.variantNameSnapshot,
        unitPrice: item.unitPriceVnd,
        quantity: item.quantity,
        lineTotal: item.lineTotalVnd,
        note: item.note,
      })),
      payment: {
        method: payment.method,
        amount: payment.amountVnd,
        receivedAmount: payment.receivedAmountVnd ?? undefined,
        changeAmount: payment.changeAmountVnd ?? undefined,
        bankCode: payment.bankCode ?? "",
        bankAccountNoMasked: payment.bankAccountNoMasked ?? "",
        bankTxnRef: payment.bankTxnRef ?? "",
        paidConfirmedBy: order.shift.staff.displayName,
        paidConfirmedAt: payment.paidConfirmedAt?.toISOString() ?? "",
        reconciliationStatus: payment.reconciliationStatus,
      },
    });
  }

  async processPending(limit = 10): Promise<ProcessResult> {
    if (!this.isEnabled()) return { processed: 0, succeeded: 0, failed: 0, blocked: 0, skipped: "Google Sheets sync disabled" };
    if (this.processing) return { processed: 0, succeeded: 0, failed: 0, blocked: 0, skipped: "Worker already running" };

    this.processing = true;
    try {
      const now = new Date();
      const jobs = await this.prisma.syncJob.findMany({
        where: {
          status: SyncJobStatus.pending,
          OR: [{ nextRunAt: null }, { nextRunAt: { lte: now } }],
        },
        orderBy: { createdAt: "asc" },
        take: limit,
      });

      const result: ProcessResult = { processed: 0, succeeded: 0, failed: 0, blocked: 0 };
      for (const job of jobs) {
        const outcome = await this.processJob(job);
        result.processed += 1;
        result[outcome] += 1;
      }
      return result;
    } finally {
      this.processing = false;
    }
  }

  async postToAppsScript(payload: GoogleSheetsSyncPayload) {
    const url = this.config.get<string>("GOOGLE_APPS_SCRIPT_WEB_APP_URL");
    const secret = this.config.get<string>("GOOGLE_APPS_SCRIPT_SECRET");
    if (!this.isEnabled() || !url || !secret) return { skipped: true, reason: "Google Sheets sync disabled or not configured" };
    const requestPayload = googleSheetsSyncPayloadSchema.parse({ ...payload, secret }) as AppsScriptRequestPayload;
    return this.sendToAppsScript(requestPayload, url);
  }

  private async processJob(job: SyncJob): Promise<"succeeded" | "failed" | "blocked"> {
    const claimed = await this.prisma.syncJob.updateMany({
      where: { id: job.id, status: SyncJobStatus.pending },
      data: { status: SyncJobStatus.running, attemptCount: { increment: 1 }, lastError: Prisma.JsonNull },
    });
    if (claimed.count === 0) return "failed";

    const url = this.config.get<string>("GOOGLE_APPS_SCRIPT_WEB_APP_URL");
    const secret = this.config.get<string>("GOOGLE_APPS_SCRIPT_SECRET");
    if (!url || !secret) {
      await this.markBlocked(job.id, "CONFIG_MISSING", "Thiếu cấu hình đồng bộ.");
      return "blocked";
    }

    try {
      const payload = googleSheetsSyncPayloadSchema.parse({ ...(job.payloadJson as Record<string, unknown>), secret }) as AppsScriptRequestPayload;
      const response = await this.sendToAppsScript(payload, url);
      if ("ok" in response && response.ok === true) {
        await this.prisma.syncJob.update({
          where: { id: job.id },
          data: { status: SyncJobStatus.succeeded, syncedAt: new Date(), nextRunAt: null, lastError: Prisma.JsonNull },
        });
        return "succeeded";
      }

      const failure = response as AppsScriptFailure;
      if (failure.error === "UNAUTHORIZED" || failure.error === "FORBIDDEN") {
        await this.markBlocked(job.id, failure.error, failure.message ?? "Kết nối từ chối xác thực.");
        return "blocked";
      }
      throw new Error(failure.message ?? failure.error ?? "Kênh đồng bộ trả về lỗi không xác định.");
    } catch (error) {
      await this.markFailed(job, error);
      return "failed";
    }
  }

  private async sendToAppsScript(payload: AppsScriptRequestPayload, url: string): Promise<AppsScriptSuccess | AppsScriptFailure> {
    const response = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(this.toAppsScriptOrderRow(payload)),
    });
    const text = await response.text();
    const body = this.parseJsonResponse(text);
    if (!response.ok) {
      return { ok: false, error: `HTTP_${response.status}`, message: typeof body?.message === "string" ? body.message : text.slice(0, 500) };
    }
    return (body ?? { ok: false, error: "EMPTY_RESPONSE", message: "Kênh đồng bộ trả response rỗng." }) as AppsScriptSuccess | AppsScriptFailure;
  }

  private toAppsScriptOrderRow(payload: AppsScriptRequestPayload): Record<string, unknown> {
    return {
      secret: payload.secret,
      idempotencyKey: payload.idempotencyKey,
      eventType: payload.eventType,
      status: payload.eventType === "order.cancelled" ? "cancelled" : "paid",
      createdAt: payload.order.createdAt,
      orderCode: payload.order.orderCode,
      receiptNo: payload.order.receiptNo,
      staffName: payload.order.staffName,
      shiftCode: payload.order.shiftCode,
      orderType: payload.order.orderType,
      subtotal: payload.order.subtotal,
      discountAmount: payload.order.discountAmount,
      totalAmount: payload.order.totalAmount,
      paymentMethod: payload.order.paymentMethod,
      paymentStatus: payload.order.paymentStatus,
      reconciliationStatus: payload.order.reconciliationStatus,
      items: payload.items,
      payment: payload.payment,
    };
  }
  private parseJsonResponse(text: string): Record<string, unknown> | undefined {
    if (!text.trim()) return undefined;
    try {
      return JSON.parse(text) as Record<string, unknown>;
    } catch {
      return { ok: false, error: "INVALID_JSON", message: text.slice(0, 500) };
    }
  }

  private async markBlocked(jobId: string, error: string, message: string) {
    await this.prisma.syncJob.update({
      where: { id: jobId },
      data: {
        status: SyncJobStatus.blocked,
        nextRunAt: null,
        lastError: { error, message, at: new Date().toISOString() } as Prisma.InputJsonValue,
      },
    });
  }

  private async markFailed(job: SyncJob, error: unknown) {
    const nextAttempt = job.attemptCount + 1;
    const delay = RETRY_DELAYS_MS[Math.min(nextAttempt - 1, RETRY_DELAYS_MS.length - 1)];
    await this.prisma.syncJob.update({
      where: { id: job.id },
      data: {
        status: SyncJobStatus.failed,
        nextRunAt: nextAttempt >= RETRY_DELAYS_MS.length ? null : new Date(Date.now() + delay),
        lastError: {
          error: error instanceof Error ? error.name : "SYNC_ERROR",
          message: error instanceof Error ? error.message : String(error),
          at: new Date().toISOString(),
        } as Prisma.InputJsonValue,
      },
    });
  }

  private isEnabled() {
    return (this.config.get<boolean>("GOOGLE_SHEETS_ENABLED") ?? false) && (this.config.get<string>("GOOGLE_SHEETS_SYNC_MODE") ?? "apps_script") === "apps_script";
  }


  private getSpreadsheetUrl() {
    const id = this.config.get<string>("GOOGLE_SHEETS_SPREADSHEET_ID");
    return id ? `https://docs.google.com/spreadsheets/d/${id}/edit` : "";
  }

  private kickWorkerSoon() {
    if (!this.isEnabled()) return;
    setTimeout(() => {
      void this.processPending(5).catch((error: unknown) => {
        this.logger.error("Google Sheets sync kick failed", error instanceof Error ? error.stack : String(error));
      });
    }, 0).unref?.();
  }
}








