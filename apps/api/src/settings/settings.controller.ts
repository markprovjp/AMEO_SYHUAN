import { Body, Controller, Get, Inject, Param, Patch } from "@nestjs/common";
import { Role } from "@prisma/client";
import { CurrentUser, Roles } from "../auth/auth.decorators";
import type { AuthUser } from "../auth/jwt";
import { SettingsService, settingValueSchema } from "./settings.service";

@Controller("admin/settings")
@Roles(Role.admin)
export class SettingsController {
  constructor(@Inject(SettingsService) private readonly settings: SettingsService) {}

  @Get()
  getSettings() {
    return this.settings.getPublicSettings();
  }

  @Patch(":key")
  saveSetting(@Param("key") key: string, @Body() body: unknown, @CurrentUser() user: AuthUser) {
    return this.settings.saveSetting(key, { ...settingValueSchema.parse(body), actorId: user.id });
  }
}
