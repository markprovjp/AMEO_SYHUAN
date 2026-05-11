import { Inject, Injectable } from "@nestjs/common";
import { OrderStatus, PaymentMethod, ReconciliationStatus, SyncJobStatus } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class ReportsService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async dailySummary() {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const tomorrowStart = new Date(todayStart);
    tomorrowStart.setDate(tomorrowStart.getDate() + 1);
    const orderWhere = { status: { not: OrderStatus.cancelled }, createdAt: { gte: todayStart, lt: tomorrowStart } };

    const [orders, revenue, qrPending, syncFailed, openShifts] = await Promise.all([
      this.prisma.order.count({ where: orderWhere }),
      this.prisma.order.aggregate({ where: orderWhere, _sum: { totalAmountVnd: true } }),
      this.prisma.payment.count({ where: { method: PaymentMethod.bank_qr, reconciliationStatus: ReconciliationStatus.pending, order: { createdAt: { gte: todayStart, lt: tomorrowStart } } } }),
      this.prisma.syncJob.count({ where: { status: { in: [SyncJobStatus.failed, SyncJobStatus.blocked] } } }),
      this.prisma.shift.count({ where: { closedAt: null } }),
    ]);
    return {
      orders,
      orderCount: orders,
      revenue: revenue._sum.totalAmountVnd ?? 0,
      netSalesVnd: revenue._sum.totalAmountVnd ?? 0,
      qrPending,
      syncFailed,
      openShifts,
    };
  }
}
