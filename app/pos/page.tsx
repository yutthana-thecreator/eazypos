import { prisma } from "@/lib/db";
import { requirePage } from "@/lib/context";
import { can } from "@/lib/roles";
import { getLang } from "@/lib/i18n-server";
import { validPromptpayId } from "@/lib/promptpay";
import { productImageUrl } from "@/lib/productImage";
import { loadShopOptions } from "@/lib/optionLoad";
import PosClient from "./PosClient";

export const dynamic = "force-dynamic";

export default async function PosPage() {
  const ctx = await requirePage("sell");
  const { shop } = ctx;
  const [categories, products, tables, opts] = await Promise.all([
    prisma.category.findMany({ where: { shopId: shop.id }, orderBy: { sortOrder: "asc" }, select: { id: true, name: true, nameEn: true } }),
    prisma.product.findMany({
      where: { shopId: shop.id, active: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true, nameEn: true, price: true, categoryId: true, barcode: true, soldOut: true, imageAt: true },
    }),
    prisma.diningTable.findMany({ where: { shopId: shop.id, active: true }, orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
    loadShopOptions(shop.id),
  ]);
  return (
    <PosClient
      lang={await getLang()}
      shop={{ shopType: shop.shopType, useKitchen: shop.useKitchen, useQueue: shop.useQueue, hasPromptpay: validPromptpayId(shop.promptpayId) }}
      optionGroups={opts.groups}
      categories={categories}
      products={products.map(({ imageAt, ...p }) => ({ ...p, img: productImageUrl(p.id, imageAt), groupIds: opts.byProduct.get(p.id) ?? [] }))}
      tables={tables}
      canManage={can(ctx.role, "manage")}
    />
  );
}
