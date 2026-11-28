import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { SHOP_COOKIE } from "@/lib/auth";
import { apiError, readJson, requireApi, str } from "@/lib/context";
import { ok } from "@/lib/http";

export const runtime = "nodejs";

// เจ้าของสลับสาขาที่กำลังดู (เก็บใน cookie ต่อเครื่อง) · allowInactive: แพ็กหมดก็ยังสลับดูได้
export async function POST(req: Request) {
  const g = await requireApi("admin", { allowInactive: true });
  if (g.error) return g.error;
  const shopId = str((await readJson(req)).shopId, 40);
  const shop = await prisma.shop.findFirst({ where: { id: shopId, orgId: g.ctx.org.id } });
  if (!shop) return apiError("ไม่พบร้าน", 404);
  (await cookies()).set(SHOP_COOKIE, shop.id, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365, secure: process.env.NODE_ENV === "production" });
  return ok();
}
