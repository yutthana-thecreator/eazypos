import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { makeL } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { tableByToken } from "@/lib/qr";
import { productImageUrl } from "@/lib/productImage";
import { validPromptpayId } from "@/lib/promptpay";
import { loadShopOptions } from "@/lib/optionLoad";
import QMenu from "./QMenu";

export const dynamic = "force-dynamic";
// หน้าลูกค้า: ไม่ให้ search engine เก็บลิงก์โต๊ะ
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function QPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const lang = await getLang();
  const L = makeL(lang);
  const table = await tableByToken(token);
  if (!table) {
    return (
      <div className="auth-wrap">
        <div className="auth-card center">
          <h1>{L("ลิงก์นี้ใช้ไม่ได้แล้ว", "This link no longer works")}</h1>
          <p className="sub">{L("กรุณาแจ้งพนักงานเพื่อขอ QR ใหม่ หรือสั่งกับพนักงานโดยตรง", "Please ask the staff for a new QR code, or order with them directly")}</p>
        </div>
      </div>
    );
  }
  const { shop } = table;
  const [categories, products, opts] = await Promise.all([
    prisma.category.findMany({ where: { shopId: shop.id }, orderBy: { sortOrder: "asc" }, select: { id: true, name: true, nameEn: true } }),
    prisma.product.findMany({
      where: { shopId: shop.id, active: true, showOnQr: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true, nameEn: true, price: true, categoryId: true, soldOut: true, imageAt: true },
    }),
    loadShopOptions(shop.id),
  ]);
  return <QMenu lang={lang} token={token} shopName={shop.name} tableName={table.name} categories={categories}
    prepay={shop.qrPayMode === "before"} hasPromptpay={validPromptpayId(shop.promptpayId)} optionGroups={opts.groups}
    products={products.map(({ imageAt, ...p }) => ({ ...p, img: productImageUrl(p.id, imageAt), groupIds: opts.byProduct.get(p.id) ?? [] }))} />;
}
