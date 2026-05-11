import { z } from "zod";

const booleanText = z.enum(["true", "false"]).transform((value) => value === "true");

export const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().url(),
  SESSION_SECRET: z.string().min(12),
  APP_ORIGIN: z.string().url().default("http://localhost:5173"),
  ADMIN_ORIGIN: z.string().url().default("http://localhost:5174"),
  GOOGLE_SHEETS_ENABLED: booleanText.default("false"),
  GOOGLE_SHEETS_SPREADSHEET_ID: z.string().optional().or(z.literal("")),
  GOOGLE_SHEETS_SYNC_MODE: z.enum(["apps_script", "disabled"]).default("apps_script"),
  GOOGLE_APPS_SCRIPT_WEB_APP_URL: z.string().url().optional().or(z.literal("")),
  GOOGLE_APPS_SCRIPT_SECRET: z.string().optional().or(z.literal("")),
  GOOGLE_SHEETS_WORKER_INTERVAL_MS: z.coerce.number().int().min(1000).default(15000),
  CASH_DELTA_WARNING_THRESHOLD: z.coerce.number().int().min(0).default(50000),
});

export type ApiEnv = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>) {
  return envSchema.parse(config);
}

