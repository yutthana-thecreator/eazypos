import { prisma } from "@/lib/db";
import { requireApi } from "@/lib/context";
import { ok } from "@/lib/http";
import { toOrderDto } from "@/lib/orderDto";

export const runtime = "nodejs";

// ตั๋วครัวที่ยังไม่จบ (รอรับ/ใหม่/กำลังทำ/พร้อมเสิร์ฟ) ของ 24 ชม.ล่าสุด — จอครัวดึงทุก 5 วินาที
export async function GET() {
  const g = await requireApi("kitchen");
  if (g.error) return g.error;
  const orders = await prisma.order.findMany({
    where: {
      shopId: g.ctx.shop.id,
      status: { not: "void" },
      kitchenStatus: { in: ["pending", "new", "preparing", "ready"] },
      createdAt: { gte: new Date(Date.now() - 24 * 3600 * 1000) },
    },
    include: { items: true },
    orderBy: { number: "asc" },
    take: 200,
  });
  return ok({ orders: orders.map(toOrderDto), now: new Date().toISOString() });
}
