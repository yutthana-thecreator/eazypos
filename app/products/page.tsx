import { prisma } from "@/lib/db";
import { requirePage } from "@/lib/context";
import { getLang } from "@/lib/i18n-server";
import { productImageUrl } from "@/lib/productImage";
import { loadShopOptions } from "@/lib/optionLoad";
import ProductsClient from "./ProductsClient";

export const dynamic = "force-dynamic";

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const ctx = await requirePage("manage");
  const { shop } = ctx;
  const [categories, products, opts] = await Promise.all([
    prisma.category.findMany({ where: { shopId: shop.id }, orderBy: { sortOrder: "asc" }, select: { id: true, name: true, nameEn: true } }),
    prisma.product.findMany({
      where: { shopId: shop.id },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: {
        id: true, name: true, nameEn: true, price: true, cost: true, barcode: true, categoryId: true, active: true, showOnQr: true, soldOut: true, imageAt: true,
        stockLinks: { select: { qtyPerSale: true, stockItem: { select: { name: true, qty: true, unit: true } } } },
      },
    }),
    loadShopOptions(shop.id),
  ]);
  return (
    <ProductsClient
      lang={await getLang()}
      retail={shop.shopType === "retail"}
      qrOrdering={shop.qrOrdering}
      welcome={(await searchParams).welcome === "1"}
      categories={categories}
      optionGroups={opts.groups}
      products={products.map(({ imageAt, stockLinks, ...p }) => ({ ...p, img: productImageUrl(p.id, imageAt), groupIds: opts.byProduct.get(p.id) ?? [], stock: stockLinks.map((l) => ({ name: l.stockItem.name, qty: l.stockItem.qty, unit: l.stockItem.unit, per: l.qtyPerSale })) }))}
    />
  );
}
