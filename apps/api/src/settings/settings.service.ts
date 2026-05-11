import { Inject, Injectable } from "@nestjs/common";
import { AuditAction, Prisma } from "@prisma/client";
import { z } from "zod";
import { AuditService } from "../audit/audit.service";
import { PrismaService } from "../prisma/prisma.service";

export const settingValueSchema = z.object({
  group: z.enum(["receipt", "cup", "printer", "bankQr", "security"]),
  value: z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])),
  reason: z.string().min(3).optional(),
});

export type SettingValueInput = z.infer<typeof settingValueSchema>;
export type SaveSettingInput = SettingValueInput & { actorId: string };

const defaults: Record<string, { group: SettingValueInput["group"]; value: Record<string, string | number | boolean | null> }> = {
  receipt: {
    group: "receipt",
    value: {
      showShopName: true,
      showShiftCode: false,
      showPaymentMethod: false,
      showCustomerPoints: true,
      paperWidth: "80mm",
      shopAddress: "ĐC: 246 Lê Hồng Phong, P. Phước Hải, TP. Nha Trang",
      shopPhone: "ĐT: 0326 941 727",
      footerText: "AMEO xin cảm ơn !",
    },
  },
  cup: {
    group: "cup",
    value: {
      showProductName: true,
      showVariant: true,
      showNote: true,
      showLabelNumber: true,
      onlyTakeaway: true,
      minimumCups: 2,
      labelWidthMm: 50,
      labelHeightMm: 30,
    },
  },
  printer: {
    group: "printer",
    value: {
      receiptPrinter: "iTP5 - Thermal Receipt Printer",
      receiptModel: "iTP5",
      receiptInterface: "USB/RS232/Ethernet",
      receiptCommand: "EPSON ESC/POS",
      receiptPaperWidthMm: 80,
      receiptPrintableWidthMm: 72,
      receiptCharsPerLine: 42,
      receiptFeedLines: 4,
      cupLabelPrinter: "Xprinter XP-350B",
      cupLabelModel: "XP-350B",
      cupLabelInterface: "USB",
      cupLabelDpi: 203,
      cupLabelPaperRangeMm: "20-82mm",
      cupLabelWidthMm: 50,
      cupLabelHeightMm: 30,
      mode: "browser",
      fallbackBrowserPrint: true,
    },
  },
  bankQr: { group: "bankQr", value: { enabled: true, bankName: "", accountMasked: "", transferContent: "AMEO {orderCode}", requireBankTxnRef: false } },
  security: { group: "security", value: { requireLoginForShift: true, allowManagerConfig: true, lockInactiveStaff: true, sessionMinutes: 480 } },
};

function normalizeLegacySettingValue(key: string, fallback: Record<string, string | number | boolean | null>, rowValue: Record<string, unknown>) {
  const value = { ...fallback, ...rowValue } as Record<string, string | number | boolean | null>;
  if (key === "printer") {
    if (value.receiptPrinter === "RECEIPT_PRINTER") value.receiptPrinter = fallback.receiptPrinter;
    if (value.cupLabelPrinter === "CUP_LABEL_PRINTER") value.cupLabelPrinter = fallback.cupLabelPrinter;
  }
  return value;
}

@Injectable()
export class SettingsService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(AuditService) private readonly audit: AuditService,
  ) {}

  async getPublicSettings() {
    const rows = await this.prisma.systemSetting.findMany({ orderBy: { key: "asc" } });
    const byKey = new Map(rows.map((row) => [row.key, row]));
    return Object.fromEntries(
      Object.entries(defaults).map(([key, fallback]) => {
        const row = byKey.get(key);
        const rowValue = (row?.valueJson as Record<string, unknown> | undefined) ?? {};
        const value = normalizeLegacySettingValue(key, fallback.value, rowValue);
        return [
          key,
          {
            key,
            group: row?.group ?? fallback.group,
            value,
            updatedAt: row?.updatedAt?.toISOString() ?? null,
          },
        ];
      }),
    );
  }

  async saveSetting(key: string, input: SaveSettingInput) {
    const fallback = defaults[key];
    if (!fallback) throw new Error(`Unknown setting ${key}`);
    const value = { ...fallback.value, ...input.value };
    const setting = await this.prisma.systemSetting.upsert({
      where: { key },
      update: { group: input.group, valueJson: value as Prisma.InputJsonValue, updatedBy: input.actorId },
      create: { key, group: input.group, valueJson: value as Prisma.InputJsonValue, updatedBy: input.actorId },
    });
    await this.audit.record({ actorId: input.actorId, action: AuditAction.sync_config_update, entityType: "SystemSetting", entityId: key, reason: input.reason, metadata: { group: input.group, value } });
    return { key: setting.key, group: setting.group, value, updatedAt: setting.updatedAt.toISOString() };
  }
}
