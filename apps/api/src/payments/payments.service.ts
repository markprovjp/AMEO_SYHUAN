import { Inject, Injectable } from "@nestjs/common";
import { PaymentMethod } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class PaymentsService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  listQrReconciliation() {
    return this.prisma.payment.findMany({
      where: { method: PaymentMethod.bank_qr },
      orderBy: { createdAt: "desc" },
      include: { order: true, paidConfirmedBy: { select: { displayName: true } } },
    });
  }
}
