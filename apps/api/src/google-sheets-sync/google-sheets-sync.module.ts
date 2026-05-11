import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { GoogleSheetsSyncController } from "./google-sheets-sync.controller";
import { GoogleSheetsSyncService } from "./google-sheets-sync.service";

@Module({ imports: [ConfigModule], controllers: [GoogleSheetsSyncController], providers: [GoogleSheetsSyncService], exports: [GoogleSheetsSyncService] })
export class GoogleSheetsSyncModule {}
