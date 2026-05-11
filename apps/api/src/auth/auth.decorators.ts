import { createParamDecorator, ExecutionContext, SetMetadata } from "@nestjs/common";
import { Role } from "@prisma/client";
import type { AuthUser } from "./jwt";

export const IS_PUBLIC_ROUTE = "isPublicRoute";
export const REQUIRED_ROLES = "requiredRoles";

export const Public = () => SetMetadata(IS_PUBLIC_ROUTE, true);
export const Roles = (...roles: Role[]) => SetMetadata(REQUIRED_ROLES, roles);

export const CurrentUser = createParamDecorator((_data: unknown, context: ExecutionContext) => {
  const request = context.switchToHttp().getRequest<{ user?: AuthUser }>();
  return request.user ?? null;
});

