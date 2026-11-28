import { randomBytes } from "crypto";
import { prisma } from "@/lib/db";
import { apiError, readJson, requireApi, str } from "@/lib/context";
import { fail, ok } from "@/lib/http";

export const runtime = "nodejs";

type P = { params: Promise<{ id: string }> };

// แก้ชื่อ / เปิด-ปิด / ออก QR ใหม่ (QR เดิมที่พิมพ์ไปแล้วจะใช้ไม่ได้)
export async function PATCH(req: Request, { params }: P) {
  const g = await requireApi("manage");
  if (g.error) return g.error;
  try {
    const { id } = await params;
    const b = await readJson(req);
    const data: { name?: string; active?: boolean; token?: string } = {};
    if (b.name !== undefined) {
      data.name = str(b.name, 30);
      if (!data.name) return apiError("กรอกชื่อโต๊ะ");
    }
    if (typeof b.active === "boolean") data.active = b.active;
    if (b.regenerate === true) data.token = randomBytes(12).toString("base64url");
    const r = await prisma.diningTable.updateMany({ where: { id, shopId: g.ctx.shop.id }, data });
    if (r.count === 0) return apiError("ไม่พบโต๊ะ", 404);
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
    const r = await prisma.diningTable.deleteMany({ where: { id, shopId: g.ctx.shop.id } });
    if (r.count === 0) return apiError("ไม่พบโต๊ะ", 404);
    return ok();
  } catch (e) {
    return fail(e);
  }
}
