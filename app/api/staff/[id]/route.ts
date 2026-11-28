import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { apiError, readJson, requireApi, str } from "@/lib/context";
import { fail, ok, staffLimit } from "@/lib/http";
import { STAFF_ROLES } from "@/lib/roles";

export const runtime = "nodejs";

type P = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: P) {
  const g = await requireApi("admin");
  if (g.error) return g.error;
  const { shop, org } = g.ctx;
  try {
    const { id } = await params;
    const staff = await prisma.staff.findFirst({ where: { id, shopId: shop.id } });
    if (!staff) return apiError("ไม่พบพนักงาน", 404);
    const b = await readJson(req);
    const data: { name?: string; role?: string; pinHash?: string; isActive?: boolean } = {};
    if (b.name !== undefined) {
      data.name = str(b.name, 60);
      if (!data.name) return apiError("กรอกชื่อพนักงาน");
    }
    if (b.role !== undefined) {
      data.role = str(b.role, 20);
      if (!(STAFF_ROLES as readonly string[]).includes(data.role)) return apiError("ตำแหน่งไม่ถูกต้อง");
    }
    if (b.pin !== undefined && b.pin !== "") {
      const pin = str(b.pin, 12);
      if (!/^\d{4,6}$/.test(pin)) return apiError("PIN ต้องเป็นตัวเลข 4–6 หลัก");
      data.pinHash = hashPassword(pin);
    }
    if (typeof b.isActive === "boolean") {
      if (b.isActive && !staff.isActive) {
        const limit = await staffLimit(org, shop.id);
        if (limit) return apiError(limit, 409, "plan_limit");
      }
      data.isActive = b.isActive;
    }
    await prisma.staff.update({ where: { id }, data });
    return ok();
  } catch (e) {
    return fail(e);
  }
}

export async function DELETE(_req: Request, { params }: P) {
  const g = await requireApi("admin");
  if (g.error) return g.error;
  try {
    const { id } = await params;
    const r = await prisma.staff.deleteMany({ where: { id, shopId: g.ctx.shop.id } });
    if (r.count === 0) return apiError("ไม่พบพนักงาน", 404);
    return ok();
  } catch (e) {
    return fail(e);
  }
}
