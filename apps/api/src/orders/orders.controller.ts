import { Body, Controller, Get, Inject, Param, Patch, Post, Query } from "@nestjs/common";
import { createOrderDraftSchema } from "@sy-huan/shared";
import { z } from "zod";
import { OrdersService } from "./orders.service";

const reasonSchema = z.object({ reason: z.string().min(1).optional() }).default({});
const reconcileSchema = z.object({ status: z.enum(["matched", "mismatch", "needs_review"]), reason: z.string().min(1).optional() });
const listOrdersQuerySchema = z.object({ paymentMethod: z.enum(["cash", "bank_qr"]).optional(), businessDate: z.enum(["today"]).optional() });

@Controller("orders")
export class OrdersController {
  constructor(@Inject(OrdersService) private readonly orders: OrdersService) {}

  @Get()
  listRecent(@Query("paymentMethod") paymentMethod?: string, @Query("businessDate") businessDate?: string) {
    return this.orders.listRecent(listOrdersQuerySchema.parse({ paymentMethod, businessDate }));
  }

  @Post()
  create(@Body() body: unknown) {
    return this.orders.createOrder(createOrderDraftSchema.parse(body));
  }

  @Patch(":id/cancel")
  cancel(@Param("id") id: string, @Body() body: unknown) {
    return this.orders.cancelOrder(id, reasonSchema.parse(body ?? {}));
  }

  @Post(":id/reprint")
  reprint(@Param("id") id: string, @Body() body: unknown) {
    return this.orders.reprintOrder(id, reasonSchema.parse(body ?? {}));
  }

  @Patch(":id/qr-reconciliation")
  reconcileQr(@Param("id") id: string, @Body() body: unknown) {
    return this.orders.reconcileQr(id, reconcileSchema.parse(body));
  }
}
