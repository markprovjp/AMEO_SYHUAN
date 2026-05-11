import { Body, Controller, Get, Inject, Param, Patch, Post } from "@nestjs/common";
import { approveShiftSchema, closeShiftSchema, openShiftSchema, ShiftsService } from "./shifts.service";

@Controller("admin/shifts")
export class ShiftsController {
  constructor(@Inject(ShiftsService) private readonly shifts: ShiftsService) {}

  @Get()
  list() {
    return this.shifts.listRecent();
  }

  @Post()
  open(@Body() body: unknown) {
    return this.shifts.openShift(openShiftSchema.parse(body));
  }

  @Patch(":id/close")
  close(@Param("id") id: string, @Body() body: unknown) {
    return this.shifts.closeShift(id, closeShiftSchema.parse(body));
  }

  @Patch(":id/approve-delta")
  approveDelta(@Param("id") id: string, @Body() body: unknown) {
    return this.shifts.approveDelta(id, approveShiftSchema.parse(body));
  }
}