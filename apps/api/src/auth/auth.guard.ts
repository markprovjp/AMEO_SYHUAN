import { CanActivate, ExecutionContext, ForbiddenException, Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Reflector } from "@nestjs/core";
import { Role } from "@prisma/client";
import { IS_PUBLIC_ROUTE, REQUIRED_ROLES } from "./auth.decorators";
import { verifyJwt, type AuthUser } from "./jwt";

type RequestWithUser = {
  headers: Record<string, string | string[] | undefined>;
  user?: AuthUser;
};

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    @Inject(Reflector) private readonly reflector: Reflector,
    @Inject(ConfigService) private readonly config: ConfigService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_ROUTE, [context.getHandler(), context.getClass()]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const header = Array.isArray(request.headers.authorization) ? request.headers.authorization[0] : request.headers.authorization;
    const token = header?.startsWith("Bearer ") ? header.slice("Bearer ".length) : "";
    const user = token ? verifyJwt(token, this.config.getOrThrow<string>("SESSION_SECRET")) : null;
    if (!user) throw new UnauthorizedException("Phiên đăng nhập không hợp lệ hoặc đã hết hạn");

    request.user = user;
    const requiredRoles = this.reflector.getAllAndOverride<Role[]>(REQUIRED_ROLES, [context.getHandler(), context.getClass()]) ?? [];
    if (requiredRoles.length > 0 && !requiredRoles.includes(user.role)) {
      throw new ForbiddenException("Tài khoản không có quyền thực hiện thao tác này");
    }

    return true;
  }
}
