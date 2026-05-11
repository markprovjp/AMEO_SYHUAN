import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class PrintingService {
  constructor(private readonly prisma: PrismaService) {}

  listDevices() {
    return this.prisma.printDevice.findMany({ where: { active: true }, orderBy: { role: "asc" } });
  }
}
