import { Body, Controller, Get, Inject, Param, Patch, Post } from "@nestjs/common";
import { Role } from "@prisma/client";
import { z } from "zod";
import { CurrentUser, Roles } from "../auth/auth.decorators";
import type { AuthUser } from "../auth/jwt";
import { CatalogService } from "./catalog.service";

const variantSchema = z.object({ name: z.string().min(1), priceVnd: z.number().int().min(0) });
const productSchema = z.object({
  name: z.string().min(1),
  categoryId: z.string().min(1),
  imageUrl: z.string().trim().default(""),
  variants: z.array(variantSchema).min(1),
  active: z.boolean().default(true),
  recommended: z.boolean().default(false),
  printCupLabel: z.boolean().default(true),
  reason: z.string().optional(),
});
const categorySchema = z.object({ name: z.string().min(1), sortOrder: z.number().int().default(0), active: z.boolean().default(true), reason: z.string().optional() });

@Controller("catalog")
export class CatalogController {
  constructor(@Inject(CatalogService) private readonly catalog: CatalogService) {}

  @Get("menu")
  menu() {
    return this.catalog.getMenu();
  }

  @Get("products")
  products() {
    return this.catalog.listProducts();
  }

  @Get("categories")
  categories() {
    return this.catalog.listCategories();
  }

  @Roles(Role.admin)
  @Post("products")
  createProduct(@Body() body: unknown, @CurrentUser() user: AuthUser) {
    return this.catalog.createProduct({ ...productSchema.parse(body), actorId: user.id });
  }

  @Roles(Role.admin)
  @Patch("products/:id")
  updateProduct(@Param("id") id: string, @Body() body: unknown, @CurrentUser() user: AuthUser) {
    return this.catalog.updateProduct(id, { ...productSchema.parse(body), actorId: user.id });
  }

  @Roles(Role.admin)
  @Post("categories")
  createCategory(@Body() body: unknown, @CurrentUser() user: AuthUser) {
    return this.catalog.createCategory({ ...categorySchema.parse(body), actorId: user.id });
  }

  @Roles(Role.admin)
  @Patch("categories/:id")
  updateCategory(@Param("id") id: string, @Body() body: unknown, @CurrentUser() user: AuthUser) {
    return this.catalog.updateCategory(id, { ...categorySchema.parse(body), actorId: user.id });
  }
}
