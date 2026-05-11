import { Body, Controller, Get, Inject, Param, Patch, Post } from "@nestjs/common";
import { Role } from "@prisma/client";
import { z } from "zod";
import { CurrentUser, Roles } from "../auth/auth.decorators";
import type { AuthUser } from "../auth/jwt";
import { UsersService } from "./users.service";

const staffSchema = z.object({
  displayName: z.string().min(1),
  username: z.string().min(1),
  password: z.string().min(8).optional(),
  role: z.enum(["staff", "admin"]),
  active: z.boolean().default(true),
  reason: z.string().optional(),
});

@Controller("users")
@Roles(Role.admin)
export class UsersController {
  constructor(@Inject(UsersService) private readonly users: UsersService) {}

  @Get()
  listStaff() {
    return this.users.listStaff();
  }

  @Post()
  createStaff(@Body() body: unknown, @CurrentUser() user: AuthUser) {
    return this.users.createStaff({ ...staffSchema.parse(body), actorId: user.id });
  }

  @Patch(":id")
  updateStaff(@Param("id") id: string, @Body() body: unknown, @CurrentUser() user: AuthUser) {
    return this.users.updateStaff(id, { ...staffSchema.parse(body), actorId: user.id });
  }
}
