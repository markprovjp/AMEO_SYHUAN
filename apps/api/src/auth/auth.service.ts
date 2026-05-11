import { Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { z } from "zod";
import { PrismaService } from "../prisma/prisma.service";
import { loginSchema } from "./dto/login.dto";
import { issueJwt } from "./jwt";
import { verifyPassword } from "./password";

@Injectable()
export class AuthService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(ConfigService) private readonly config: ConfigService,
  ) {}

  async login(input: z.infer<typeof loginSchema>) {
    const user = await this.prisma.user.findUnique({ where: { username: input.username } });
    if (!user?.active || !(await verifyPassword(input.password, user.passwordHash))) {
      throw new UnauthorizedException("Sai tài khoản hoặc mật khẩu");
    }

    const sessionMinutes = Number(this.config.get("SESSION_MINUTES") ?? 480);
    const authUser = { id: user.id, username: user.username, displayName: user.displayName, role: user.role };
    const accessToken = issueJwt(authUser, this.config.getOrThrow<string>("SESSION_SECRET"), sessionMinutes * 60);
    return {
      accessToken,
      expiresIn: sessionMinutes * 60,
      user: authUser,
    };
  }
}
