import { Controller, Get, Inject } from "@nestjs/common";
import { PaymentsService } from "./payments.service";

@Controller("admin/payments")
export class PaymentsController {
  constructor(@Inject(PaymentsService) private readonly payments: PaymentsService) {}

  @Get("qr-reconciliation")
  qrReconciliation() {
    return this.payments.listQrReconciliation();
  }
}
