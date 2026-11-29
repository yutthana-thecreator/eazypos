import { prisma } from "@/lib/db";
import { requireApi } from "@/lib/context";
import { ok } from "@/lib/http";
import { bkkDate } from "@/lib/dates";

export const runtime = "nodejs";

// จอเรียกคิว: เลขคิววันนี้ที่กำลังทำ / พร้อมรับ (ครัวกด "เสิร์ฟแล้ว" = หายจากจอ) — ดึงทุก 4 วินาที
export async function GET() {
  const g = await requireApi("kitchen");
  if (g.error) return g.error;
  const orders = await prisma.order.findMany({
    where: { shopId: g.ctx.shop.id, businessDate: bkkDate(), queueNo: { not: null }, status: { not: "void" }, kitchenStatus: { in: ["new", "preparing", "ready"] } },
    orderBy: { queueNo: "asc" },
    select: { queueNo: true, kitchenStatus: true, updatedAt: true },
    take: 200,
  });
  return ok({
    preparing: orders.filter((o) => o.kitchenStatus !== "ready").map((o) => o.queueNo),
    // พร้อมรับ: เรียงจากล่าสุดก่อน (ลูกค้าเห็นเลขที่เพิ่งเรียก)
    ready: orders.filter((o) => o.kitchenStatus === "ready").sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()).map((o) => o.queueNo),
  });
}
