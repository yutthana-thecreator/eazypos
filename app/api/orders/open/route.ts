import { prisma } from "@/lib/db";
import { requireApi } from "@/lib/context";
import { ok } from "@/lib/http";
import { toOrderDto } from "@/lib/orderDto";

export const runtime = "nodejs";

// บิลที่ยังไม่จ่ายทั้งหมดของร้าน (รวมออเดอร์ QR ที่รอรับ) — หน้าบิลดึงซ้ำเป็นระยะ
export async function GET() {
  const g = await requireApi("sell");
  if (g.error) return g.error;
  const orders = await prisma.order.findMany({
    where: { shopId: g.ctx.shop.id, status: "open" },
    include: { items: true },
    orderBy: { number: "asc" },
    take: 300,
  });
  return ok({ orders: orders.map(toOrderDto) });
}
