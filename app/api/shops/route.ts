import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { SHOP_COOKIE } from "@/lib/auth";
import { apiError, readJson, requireApi, str } from "@/lib/context";
import { fail, ok, shopLimit } from "@/lib/http";

export const runtime = "nodejs";

// เพิ่มร้าน/สาขาใหม่ (ตามลิมิตแพ็ก) แล้วสลับไปร้านนั้น
export async function POST(req: Request) {
  const g = await requireApi("admin");
  if (g.error) return g.error;
  try {
    const b = await readJson(req);
    const name = str(b.name, 80);
    if (!name) return apiError("กรอกชื่อร้าน/สาขา");
    const shopType = b.shopType === "retail" ? "retail" : "restaurant";
    const limit = await shopLimit(g.ctx.org);
    if (limit) return apiError(limit, 409, "plan_limit");
    const restaurant = shopType === "restaurant";
    const shop = await prisma.shop.create({
      data: { orgId: g.ctx.org.id, name, shopType, useKitchen: restaurant, qrOrdering: restaurant, promptpayId: g.ctx.shop.promptpayId },
    });
    (await cookies()).set(SHOP_COOKIE, shop.id, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365, secure: process.env.NODE_ENV === "production" });
    return ok({ id: shop.id });
  } catch (e) {
    return fail(e);
  }
}
