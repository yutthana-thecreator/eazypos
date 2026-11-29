import { prisma } from "@/lib/db";
import { apiError, readJson, requireApi, str } from "@/lib/context";
import { fail, ok } from "@/lib/http";
import { parseMoney } from "@/lib/money";
import { setProductGroups } from "@/lib/options";

export const runtime = "nodejs";

type P = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: P) {
  const b = await readJson(req);
  // แคชเชียร์กด "หมด/มีขาย" ได้อย่างเดียว · แก้อย่างอื่นต้องเป็นผู้จัดการ/เจ้าของ
  const soldOutOnly = Object.keys(b).length === 1 && typeof b.soldOut === "boolean";
  const g = await requireApi(soldOutOnly ? "sell" : "manage");
  if (g.error) return g.error;
  const { shop } = g.ctx;
  try {
    const { id } = await params;
    const product = await prisma.product.findFirst({ where: { id, shopId: shop.id }, include: { stockLinks: { select: { id: true } } } });
    if (!product) return apiError("ไม่พบสินค้า", 404);

    const data: {
      name?: string; nameEn?: string; price?: number; cost?: number; barcode?: string | null; categoryId?: string | null;
      active?: boolean; showOnQr?: boolean; soldOut?: boolean; sortOrder?: number;
    } = {};
    if (b.name !== undefined) {
      data.name = str(b.name, 80);
      if (!data.name) return apiError("กรอกชื่อสินค้า");
    }
    if (b.nameEn !== undefined) data.nameEn = str(b.nameEn, 80);
    if (b.price !== undefined) {
      const v = parseMoney(b.price, 1_000_000);
      if (v === null) return apiError("ราคาไม่ถูกต้อง");
      data.price = v;
    }
    if (b.cost !== undefined) {
      const v = parseMoney(b.cost, 1_000_000);
      if (v === null) return apiError("ต้นทุนไม่ถูกต้อง");
      data.cost = v;
    }
    if (b.barcode !== undefined) data.barcode = str(b.barcode, 60) || null;
    if (b.categoryId !== undefined) {
      const categoryId = str(b.categoryId, 40) || null;
      if (categoryId && !(await prisma.category.findFirst({ where: { id: categoryId, shopId: shop.id }, select: { id: true } }))) {
        return apiError("ไม่พบหมวด", 404);
      }
      data.categoryId = categoryId;
    }
    if (typeof b.active === "boolean") data.active = b.active;
    if (typeof b.showOnQr === "boolean") data.showOnQr = b.showOnQr;
    if (typeof b.soldOut === "boolean") data.soldOut = b.soldOut;
    if (Number.isInteger(b.sortOrder)) data.sortOrder = b.sortOrder as number;

    await prisma.$transaction(async (tx) => {
      await tx.product.update({ where: { id }, data });
      // เปิด "นับสต็อก" ให้สินค้าที่ยังไม่ผูกสต็อก → สร้างรายการสต็อกชื่อเดียวกัน (ยอด 0 ไปรับเข้าที่หน้าสต็อก)
      if (b.trackStock === true && product.stockLinks.length === 0) {
        const s = await tx.stockItem.create({ data: { shopId: shop.id, name: data.name ?? product.name } });
        await tx.productStock.create({ data: { productId: id, stockItemId: s.id, qtyPerSale: 1 } });
      }
      await setProductGroups(tx, shop.id, id, b.optionGroupIds);
    });
    return ok();
  } catch (e) {
    return fail(e);
  }
}

// ลบสินค้า — บิลเก่าไม่กระทบ (ชื่อ/ราคาคัดลอกไว้ในบิลแล้ว) · รายการสต็อกที่ผูกไว้ไม่ถูกลบ
export async function DELETE(_req: Request, { params }: P) {
  const g = await requireApi("manage");
  if (g.error) return g.error;
  try {
    const { id } = await params;
    const r = await prisma.product.deleteMany({ where: { id, shopId: g.ctx.shop.id } });
    if (r.count === 0) return apiError("ไม่พบสินค้า", 404);
    return ok();
  } catch (e) {
    return fail(e);
  }
}
