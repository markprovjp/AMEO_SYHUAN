import { Inject, Injectable } from "@nestjs/common";
import { AuditAction } from "@prisma/client";
import { z } from "zod";
import { AuditService } from "../audit/audit.service";
import { PrismaService } from "../prisma/prisma.service";

export const openShiftSchema = z.object({ staffId: z.string().min(1), openingCashVnd: z.number().int().min(0), reason: z.string().min(3).optional() });
export const closeShiftSchema = z.object({ countedCashVnd: z.number().int().min(0), reason: z.string().min(3).optional() });
export const approveShiftSchema = z.object({ reason: z.string().min(3).optional() });

@Injectable()
export class ShiftsService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(AuditService) private readonly audit: AuditService,
  ) {}

  listRecent() {
    return this.prisma.shift.findMany({ take: 50, orderBy: { openedAt: "desc" }, include: { staff: true } });
  }

  async openShift(input: z.infer<typeof openShiftSchema>) {
    const staff = await this.prisma.user.findFirstOrThrow({ where: { id: input.staffId, active: true } });
    const openedAt = new Date();
    const shiftCode = 'CA-' + openedAt.getFullYear() + String(openedAt.getMonth() + 1).padStart(2, "0") + String(openedAt.getDate()).padStart(2, "0") + '-' + String(openedAt.getTime()).slice(-5);
    const shift = await this.prisma.shift.create({
      data: {
        shiftCode,
        staffId: staff.id,
        openingCashVnd: input.openingCashVnd,
        expectedCashVnd: input.openingCashVnd,
      },
      include: { staff: true },
    });
    await this.audit.record({ action: AuditAction.shift_open, entityType: "Shift", entityId: shift.id, actorId: shift.staffId, reason: input.reason, metadata: { openingCashVnd: input.openingCashVnd } });
    return shift;
  }

  async closeShift(id: string, input: z.infer<typeof closeShiftSchema>) {
    const current = await this.prisma.shift.findUniqueOrThrow({ where: { id } });
    const expectedCashVnd = current.openingCashVnd + current.cashSalesVnd;
    const cashDeltaVnd = input.countedCashVnd - expectedCashVnd;
    const shift = await this.prisma.shift.update({
      where: { id },
      data: {
        closedAt: current.closedAt ?? new Date(),
        expectedCashVnd,
        countedCashVnd: input.countedCashVnd,
        cashDeltaVnd,
        deltaReason: input.reason,
      },
      include: { staff: true },
    });
    await this.audit.record({ action: AuditAction.shift_close, entityType: "Shift", entityId: id, actorId: shift.staffId, reason: input.reason, metadata: { countedCashVnd: input.countedCashVnd, expectedCashVnd, cashDeltaVnd } });
    return shift;
  }

  async approveDelta(id: string, input: z.infer<typeof approveShiftSchema>) {
    const shift = await this.prisma.shift.update({
      where: { id },
      data: { approvedAt: new Date(), deltaReason: input.reason },
      include: { staff: true },
    });
    await this.audit.record({ action: AuditAction.cash_movement, entityType: "Shift", entityId: id, actorId: shift.staffId, reason: input.reason, metadata: { approvedAt: shift.approvedAt } });
    return shift;
  }
}