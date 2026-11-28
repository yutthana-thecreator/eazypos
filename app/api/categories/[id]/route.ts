import { prisma } from "@/lib/db";
import { apiError, readJson, requireApi, str } from "@/lib/context";
import { fail, ok } from "@/lib/http";

export const runtime = "nodejs";

type P = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: P) {
  const g = await requireApi("manage");
  if (g.error) return g.error;
  try {
    const { id } = await params;
    const b = await readJson(req);
    const data: { name?: string; nameEn?: string; sortOrder?: number } = {};
    if (b.name !== undefined) {
      data.name = str(b.name, 60);
      if (!data.name) return apiError("กรอกชื่อหมวด");
    }
    if (b.nameEn !== undefined) data.nameEn = str(b.nameEn, 60);
    if (Number.isInteger(b.sortOrder)) data.sortOrder = b.sortOrder as number;
    const r = await prisma.category.updateMany({ where: { id, shopId: g.ctx.shop.id }, data });
    if (r.count === 0) return apiError("ไม่พบหมวด", 404);
    return ok();
  } catch (e) {
    return fail(e);
  }
}

// ลบหมวด — สินค้าในหมวดไม่ถูกลบ (กลายเป็น "ไม่มีหมวด")
export async function DELETE(_req: Request, { params }: P) {
  const g = await requireApi("manage");
  if (g.error) return g.error;
  try {
    const { id } = await params;
    const r = await prisma.category.deleteMany({ where: { id, shopId: g.ctx.shop.id } });
    if (r.count === 0) return apiError("ไม่พบหมวด", 404);
    return ok();
  } catch (e) {
    return fail(e);
  }
}
