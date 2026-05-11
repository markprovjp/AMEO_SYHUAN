import { Inject, Injectable } from "@nestjs/common";
import { AuditAction, Role } from "@prisma/client";
import { AuditService } from "../audit/audit.service";
import { hashPassword } from "../auth/password";
import { PrismaService } from "../prisma/prisma.service";

type StaffInput = { displayName: string; username: string; password?: string; role: Role; active: boolean; reason?: string; actorId: string };

@Injectable()
export class UsersService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(AuditService) private readonly audit: AuditService,
  ) {}

  listStaff() {
    return this.prisma.user.findMany({
      select: { id: true, displayName: true, username: true, role: true, active: true, updatedAt: true },
      orderBy: { displayName: "asc" },
    });
  }

  async createStaff(input: StaffInput) {
    if (!input.password) throw new Error("Password is required for new staff");
    const user = await this.prisma.user.create({
      data: {
        username: input.username,
        displayName: input.displayName,
        passwordHash: await hashPassword(input.password),
        role: input.role,
        active: input.active,
      },
      select: { id: true, displayName: true, username: true, role: true, active: true, updatedAt: true },
    });
    await this.audit.record({ actorId: input.actorId, action: AuditAction.login, entityType: "User", entityId: user.id, reason: input.reason });
    return user;
  }

  async updateStaff(id: string, input: StaffInput) {
    const user = await this.prisma.user.update({
      where: { id },
      data: { username: input.username, displayName: input.displayName, role: input.role, active: input.active, ...(input.password ? { passwordHash: await hashPassword(input.password) } : {}) },
      select: { id: true, displayName: true, username: true, role: true, active: true, updatedAt: true },
    });
    await this.audit.record({ actorId: input.actorId, action: AuditAction.login, entityType: "User", entityId: id, reason: input.reason });
    return user;
  }
}
