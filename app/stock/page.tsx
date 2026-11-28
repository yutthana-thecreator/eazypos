import { prisma } from "@/lib/db";
import { requirePage } from "@/lib/context";
import { getLang } from "@/lib/i18n-server";
import StockClient from "./StockClient";

export const dynamic = "force-dynamic";

export default async function StockPage() {
  const ctx = await requirePage("manage");
  const { shop } = ctx;
  const [items, products] = await Promise.all([
    prisma.stockItem.findMany({
      where: { shopId: shop.id },
      orderBy: { name: "asc" },
      select: { id: true, name: true, unit: true, qty: true, lowThreshold: true, links: { select: { productId: true, qtyPerSale: true } } },
    }),
    prisma.product.findMany({ where: { shopId: shop.id }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  return <StockClient lang={await getLang()} items={items} products={products} />;
}
