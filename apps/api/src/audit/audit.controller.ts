import { Controller, Get, Inject } from "@nestjs/common";
import { Role } from "@prisma/client";
import { Roles } from "../auth/auth.decorators";
import { AuditService } from "./audit.service";

@Controller("admin/history")
@Roles(Role.admin)
export class AuditController {
  constructor(@Inject(AuditService) private readonly audit: AuditService) {}

  @Get()
  list() {
    return this.audit.listRecent();
  }
}
