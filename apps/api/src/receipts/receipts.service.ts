import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class ReceiptsService {
  constructor(private readonly prisma: PrismaService) {}

  getReceipt(orderId: string) {
    return this.prisma.receipt.findFirst({ where: { orderId }, orderBy: { createdAt: "desc" } });
  }
}
