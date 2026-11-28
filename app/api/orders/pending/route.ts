import { prisma } from "@/lib/db";
import { requireApi } from "@/lib/context";
import { ok } from "@/lib/http";

export const runtime = "nodejs";

// จำนวนออเดอร์จาก QR ที่รอพนักงานกดรับ — เมนูหลักดึงทุก 15 วินาทีเพื่อโชว์จุดแจ้งเตือน
export async function GET() {
  const g = await requireApi("kitchen");
  if (g.error) return g.error;
  const pending = await prisma.order.count({ where: { shopId: g.ctx.shop.id, status: "open", kitchenStatus: "pending" } });
  return ok({ pending });
}
