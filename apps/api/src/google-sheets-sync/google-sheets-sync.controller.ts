import { Body, Controller, Get, Inject, Param, Post } from "@nestjs/common";
import { Role } from "@prisma/client";
import { z } from "zod";
import { Roles } from "../auth/auth.decorators";
import { GoogleSheetsSyncService } from "./google-sheets-sync.service";

const processPendingSchema = z.object({ limit: z.number().int().min(1).max(50).default(10) }).partial().default({});

@Controller("admin/sync-jobs")
@Roles(Role.admin)
export class GoogleSheetsSyncController {
  constructor(@Inject(GoogleSheetsSyncService) private readonly sync: GoogleSheetsSyncService) {}

  @Get()
  list() {
    return this.sync.listJobs();
  }

  @Get("status")
  status() {
    return this.sync.getStatus();
  }

  @Post("process-pending")
  processPending(@Body() body: unknown) {
    const { limit } = processPendingSchema.parse(body ?? {});
    return this.sync.processPending(limit ?? 10);
  }

  @Post("retry-failed")
  retryFailed() {
    return this.sync.retryFailed();
  }

  @Post(":id/retry")
  retryOne(@Param("id") id: string) {
    return this.sync.retryOne(id);
  }
}


