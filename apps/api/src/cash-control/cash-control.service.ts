import { Inject, Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class CashControlService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  listCashDeltas() {
    return this.prisma.shift.findMany({
      where: { cashDeltaVnd: { not: null } },
      orderBy: { closedAt: "desc" },
      include: { staff: true },
    });
  }
}
