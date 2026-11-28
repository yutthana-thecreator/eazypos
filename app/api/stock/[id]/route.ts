import { prisma } from "@/lib/db";
import { apiError, readJson, requireApi, str } from "@/lib/context";
import { fail, ok } from "@/lib/http";
import { round2 } from "@/lib/money";

export const runtime = "nodejs";

type P = { params: Promise<{ id: string }> };

// แก้ชื่อ/หน่วย/จุดเตือน และ (ถ้าส่ง links มา) ตั้งใหม่ทั้งชุดว่าขายสินค้าไหนตัดรายการนี้เท่าไร
export async function PATCH(req: Request, { params }: P) {
  const g = await requireApi("manage");
  if (g.error) return g.error;
  const { shop } = g.ctx;
  try {
    const { id } = await params;
    if (!(await prisma.stockItem.findFirst({ where: { id, shopId: shop.id }, select: { id: true } }))) return apiError("ไม่พบรายการสต็อก", 404);
    const b = await readJson(req);
    const data: { name?: string; unit?: string; lowThreshold?: number } = {};
    if (b.name !== undefined) {
      data.name = str(b.name, 80);
      if (!data.name) return apiError("กรอกชื่อรายการ");
    }
    if (b.unit !== undefined) data.unit = str(b.unit, 20) || "ชิ้น";
    if (b.lowThreshold !== undefined) {
      const v = round2(Number(b.lowThreshold));
      if (!Number.isFinite(v) || v < 0 || v > 1_000_000) return apiError("จุดเตือนไม่ถูกต้อง");
      data.lowThreshold = v;
    }

    let links: { productId: string; qtyPerSale: number }[] | null = null;
    if (Array.isArray(b.links)) {
      links = [];
      for (const raw of b.links.slice(0, 200)) {
        const l = (raw ?? {}) as Record<string, unknown>;
        const qtyPerSale = Number(l.qtyPerSale);
        if (typeof l.productId !== "string" || !Number.isFinite(qtyPerSale) || qtyPerSale <= 0 || qtyPerSale > 100_000) return apiError("จำนวนที่ตัดต่อการขายไม่ถูกต้อง");
        links.push({ productId: l.productId, qtyPerSale });
      }
      const ids = [...new Set(links.map((l) => l.productId))];
      if (ids.length !== links.length) return apiError("เลือกสินค้าซ้ำ");
      const found = await prisma.product.count({ where: { id: { in: ids }, shopId: shop.id } });
      if (found !== ids.length) return apiError("ไม่พบสินค้าบางรายการ", 404);
    }

    await prisma.$transaction(async (tx) => {
      await tx.stockItem.update({ where: { id }, data });
      if (links) {
        await tx.productStock.deleteMany({ where: { stockItemId: id } });
        if (links.length) await tx.productStock.createMany({ data: links.map((l) => ({ ...l, stockItemId: id })) });
      }
    });
    return ok();
  } catch (e) {
    return fail(e);
  }
}

export async function DELETE(_req: Request, { params }: P) {
  const g = await requireApi("manage");
  if (g.error) return g.error;
  try {
    const { id } = await params;
    const r = await prisma.stockItem.deleteMany({ where: { id, shopId: g.ctx.shop.id } });
    if (r.count === 0) return apiError("ไม่พบรายการสต็อก", 404);
    return ok();
  } catch (e) {
    return fail(e);
  }
}
