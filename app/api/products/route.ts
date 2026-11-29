import { prisma } from "@/lib/db";
import { apiError, readJson, requireApi, str } from "@/lib/context";
import { fail, ok, productLimit } from "@/lib/http";
import { parseMoney, round2 } from "@/lib/money";
import { setProductGroups } from "@/lib/options";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const g = await requireApi("manage");
  if (g.error) return g.error;
  const { shop, actorName } = g.ctx;
  try {
    const b = await readJson(req);
    const name = str(b.name, 80);
    if (!name) return apiError("กรอกชื่อสินค้า");
    const limit = await productLimit(g.ctx.org, shop.id);
    if (limit) return apiError(limit, 409, "plan_limit");
    const price = parseMoney(b.price, 1_000_000);
    const cost = parseMoney(b.cost ?? 0, 1_000_000);
    if (price === null) return apiError("ราคาไม่ถูกต้อง");
    if (cost === null) return apiError("ต้นทุนไม่ถูกต้อง");
    const categoryId = str(b.categoryId, 40) || null;
    if (categoryId && !(await prisma.category.findFirst({ where: { id: categoryId, shopId: shop.id }, select: { id: true } }))) {
      return apiError("ไม่พบหมวด", 404);
    }
    const barcode = str(b.barcode, 60) || null;
    const trackStock = b.trackStock === true;
    const stockQty = trackStock ? round2(Number(b.stockQty) || 0) : 0;
    if (stockQty < 0 || stockQty > 1_000_000) return apiError("จำนวนสต็อกไม่ถูกต้อง");
    const last = await prisma.product.aggregate({ where: { shopId: shop.id }, _max: { sortOrder: true } });

    const product = await prisma.$transaction(async (tx) => {
      const p = await tx.product.create({
        data: {
          shopId: shop.id, categoryId, name, nameEn: str(b.nameEn, 80), price, cost, barcode,
          showOnQr: b.showOnQr !== false, sortOrder: (last._max.sortOrder ?? 0) + 10,
        },
      });
      // "นับสต็อกสินค้านี้" = สร้างรายการสต็อกชื่อเดียวกัน ขาย 1 ตัด 1
      if (trackStock) {
        const s = await tx.stockItem.create({ data: { shopId: shop.id, name, qty: stockQty } });
        await tx.productStock.create({ data: { productId: p.id, stockItemId: s.id, qtyPerSale: 1 } });
        if (stockQty > 0) {
          await tx.stockLog.create({ data: { shopId: shop.id, stockItemId: s.id, type: "receive", delta: stockQty, balanceAfter: stockQty, note: "ยอดเริ่มต้น", byName: actorName } });
        }
      }
      await setProductGroups(tx, shop.id, p.id, b.optionGroupIds);
      return p;
    });
    return ok({ id: product.id });
  } catch (e) {
    return fail(e);
  }
}
