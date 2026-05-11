import { Controller, Get, Inject } from "@nestjs/common";
import { ReportsService } from "./reports.service";

@Controller("admin/reports")
export class ReportsController {
  constructor(@Inject(ReportsService) private readonly reports: ReportsService) {}

  @Get("daily-summary")
  dailySummary() {
    return this.reports.dailySummary();
  }
}
