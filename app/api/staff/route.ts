import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { apiError, readJson, requireApi, str } from "@/lib/context";
import { fail, ok, staffLimit } from "@/lib/http";
import { STAFF_ROLES } from "@/lib/roles";

export const runtime = "nodejs";

const validPin = (pin: string) => /^\d{4,6}$/.test(pin);

export async function POST(req: Request) {
  const g = await requireApi("admin");
  if (g.error) return g.error;
  const { shop, org } = g.ctx;
  try {
    const b = await readJson(req);
    const name = str(b.name, 60);
    const role = str(b.role, 20);
    const pin = str(b.pin, 12);
    if (!name) return apiError("กรอกชื่อพนักงาน");
    if (!(STAFF_ROLES as readonly string[]).includes(role)) return apiError("ตำแหน่งไม่ถูกต้อง");
    if (!validPin(pin)) return apiError("PIN ต้องเป็นตัวเลข 4–6 หลัก");
    const limit = await staffLimit(org, shop.id);
    if (limit) return apiError(limit, 409, "plan_limit");
    const staff = await prisma.staff.create({ data: { shopId: shop.id, name, role, pinHash: hashPassword(pin) } });
    return ok({ id: staff.id });
  } catch (e) {
    return fail(e);
  }
}
