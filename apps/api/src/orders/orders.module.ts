import { Module } from "@nestjs/common";
import { AuditModule } from "../audit/audit.module";
import { GoogleSheetsSyncModule } from "../google-sheets-sync/google-sheets-sync.module";
import { OrdersController } from "./orders.controller";
import { OrdersService } from "./orders.service";

@Module({ imports: [AuditModule, GoogleSheetsSyncModule], controllers: [OrdersController], providers: [OrdersService], exports: [OrdersService] })
export class OrdersModule {}
