import { Controller, Get, Inject } from "@nestjs/common";
import { CashControlService } from "./cash-control.service";

@Controller("admin/cash-control")
export class CashControlController {
  constructor(@Inject(CashControlService) private readonly cashControl: CashControlService) {}

  @Get("deltas")
  cashDeltas() {
    return this.cashControl.listCashDeltas();
  }
}
