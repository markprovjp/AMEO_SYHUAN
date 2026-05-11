import { PrismaClient, Role } from "@prisma/client";
import { sampleMenuSeed } from "@sy-huan/shared";
import { hashPassword } from "../src/auth/password";

const prisma = new PrismaClient();

async function upsertUser(username: string, displayName: string, role: Role, password: string) {
  const passwordHash = await hashPassword(password);
  return prisma.user.upsert({
    where: { username },
    update: { displayName, role, active: true, passwordHash },
    create: {
      username,
      displayName,
      passwordHash,
      role,
      active: true,
    },
  });
}

async function main() {
  const admin = await upsertUser("admin", "Quản lý A MEO", Role.admin, "admin123@Ameo");
  const vanhon = await upsertUser("vanhon", "Văn Hơn", Role.staff, "nhanvien123@Ameo");

  for (const [categoryIndex, categorySeed] of sampleMenuSeed.entries()) {
    const category = await prisma.productCategory.upsert({
      where: { name: categorySeed.name },
      update: { active: true, sortOrder: categoryIndex },
      create: { name: categorySeed.name, sortOrder: categoryIndex, active: true },
    });

    for (const [productIndex, productSeed] of categorySeed.products.entries()) {
      const product = await prisma.product.upsert({
        where: { categoryId_name: { categoryId: category.id, name: productSeed.name } },
        update: { active: true, recommended: productIndex === 0, printCupLabel: true },
        create: {
          categoryId: category.id,
          name: productSeed.name,
          recommended: productIndex === 0,
          printCupLabel: true,
          active: true,
        },
      });

      for (const [variantIndex, variantSeed] of productSeed.variants.entries()) {
        await prisma.productVariant.upsert({
          where: { productId_name: { productId: product.id, name: variantSeed.name } },
          update: { priceVnd: variantSeed.priceVnd, active: true, sortOrder: variantIndex },
          create: {
            productId: product.id,
            name: variantSeed.name,
            priceVnd: variantSeed.priceVnd,
            sortOrder: variantIndex,
            active: true,
          },
        });
      }
    }
  }

  await prisma.shift.upsert({
    where: { shiftCode: "CA-DEV-SYNC" },
    update: { staffId: vanhon.id, openingCashVnd: 500000, expectedCashVnd: 500000 },
    create: { shiftCode: "CA-DEV-SYNC", staffId: vanhon.id, openingCashVnd: 500000, expectedCashVnd: 500000 },
  });

  await prisma.printDevice.createMany({
    data: [
      { name: "iTP5 - Thermal Receipt Printer 80mm", role: "receipt", mode: "browser", path: "USB/RS232/Ethernet · EPSON ESC/POS" },
      { name: "Xprinter XP-350B - Tem ly 203DPI", role: "cup_label", mode: "browser", path: "USB · 20-82mm" },
    ],
    skipDuplicates: true,
  });

  await prisma.auditLog.create({
    data: { actorId: admin.id, action: "sync_config_update", entityType: "System", entityId: "seed", reason: "Khởi tạo dữ liệu vận hành" },
  });
}

main()
  .finally(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
