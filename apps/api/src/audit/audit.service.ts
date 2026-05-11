import { Inject, Injectable } from "@nestjs/common";
import { AuditAction } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class AuditService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  record(input: { actorId?: string; action: AuditAction; entityType: string; entityId: string; reason?: string; metadata?: unknown }) {
    return this.prisma.auditLog.create({
      data: {
        actorId: input.actorId,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId,
        reason: input.reason,
        metadata: input.metadata === undefined ? undefined : JSON.parse(JSON.stringify(input.metadata)),
      },
    });
  }

  listRecent() {
    return this.prisma.auditLog.findMany({
      take: 100,
      orderBy: { createdAt: "desc" },
      include: { actor: { select: { displayName: true } } },
    });
  }
}
