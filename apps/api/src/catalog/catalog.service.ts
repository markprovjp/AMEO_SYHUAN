import { Inject, Injectable } from "@nestjs/common";
import { AuditAction } from "@prisma/client";
import { AuditService } from "../audit/audit.service";
import { PrismaService } from "../prisma/prisma.service";

type ProductInput = {
  name: string;
  categoryId: string;
  imageUrl: string;
  variants: Array<{ name: string; priceVnd: number }>;
  active: boolean;
  recommended: boolean;
  printCupLabel: boolean;
  reason?: string;
  actorId: string;
};

type CategoryInput = { name: string; sortOrder: number; active: boolean; reason?: string; actorId: string };

@Injectable()
export class CatalogService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(AuditService) private readonly audit: AuditService,
  ) {}

  getMenu() {
    return this.prisma.productCategory.findMany({
      where: { active: true },
      orderBy: { sortOrder: "asc" },
      include: {
        products: {
          where: { active: true },
          include: { variants: { where: { active: true }, orderBy: { sortOrder: "asc" } } },
          orderBy: { name: "asc" },
        },
      },
    });
  }

  listCategories() {
    return this.prisma.productCategory.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
  }

  listProducts() {
    return this.prisma.product.findMany({
      orderBy: [{ category: { sortOrder: "asc" } }, { name: "asc" }],
      include: { category: true, variants: { orderBy: { sortOrder: "asc" } } },
    });
  }

  async createCategory(input: CategoryInput) {
    const category = await this.prisma.productCategory.create({ data: { name: input.name, sortOrder: input.sortOrder, active: input.active } });
    await this.audit.record({ actorId: input.actorId, action: AuditAction.price_update, entityType: "ProductCategory", entityId: category.id, reason: input.reason });
    return category;
  }

  async updateCategory(id: string, input: CategoryInput) {
    const category = await this.prisma.productCategory.update({ where: { id }, data: { name: input.name, sortOrder: input.sortOrder, active: input.active } });
    await this.audit.record({ actorId: input.actorId, action: AuditAction.price_update, entityType: "ProductCategory", entityId: id, reason: input.reason });
    return category;
  }

  async createProduct(input: ProductInput) {
    const product = await this.prisma.product.create({
      data: {
        name: input.name,
        categoryId: input.categoryId,
        imageUrl: input.imageUrl,
        active: input.active,
        recommended: input.recommended,
        printCupLabel: input.printCupLabel,
        variants: { create: input.variants.map((variant, index) => ({ name: variant.name, priceVnd: variant.priceVnd, sortOrder: index, active: true })) },
      },
      include: { category: true, variants: { orderBy: { sortOrder: "asc" } } },
    });
    await this.audit.record({ actorId: input.actorId, action: AuditAction.price_update, entityType: "Product", entityId: product.id, reason: input.reason });
    return product;
  }

  async updateProduct(id: string, input: ProductInput) {
    const existing = await this.prisma.product.findUniqueOrThrow({ where: { id }, include: { variants: true } });
    const keptNames = new Set(input.variants.map((variant) => variant.name));
    const product = await this.prisma.$transaction(async (tx) => {
      await tx.product.update({
        where: { id },
        data: {
          name: input.name,
          categoryId: input.categoryId,
          imageUrl: input.imageUrl,
          active: input.active,
          recommended: input.recommended,
          printCupLabel: input.printCupLabel,
        },
      });

      for (const variant of existing.variants) {
        if (!keptNames.has(variant.name)) {
          await tx.productVariant.update({ where: { id: variant.id }, data: { active: false } });
        }
      }

      for (const [index, variant] of input.variants.entries()) {
        const current = existing.variants.find((item) => item.name === variant.name);
        if (current) {
          await tx.productVariant.update({ where: { id: current.id }, data: { priceVnd: variant.priceVnd, active: true, sortOrder: index } });
        } else {
          await tx.productVariant.create({ data: { productId: id, name: variant.name, priceVnd: variant.priceVnd, sortOrder: index } });
        }
      }

      return tx.product.findUniqueOrThrow({ where: { id }, include: { category: true, variants: { orderBy: { sortOrder: "asc" } } } });
    });
    await this.audit.record({ actorId: input.actorId, action: AuditAction.price_update, entityType: "Product", entityId: id, reason: input.reason });
    return product;
  }
}
