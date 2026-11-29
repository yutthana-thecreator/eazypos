import { prisma } from "@/lib/db";
import { apiError } from "@/lib/context";
import { ok } from "@/lib/http";
import { tableByToken } from "@/lib/qr";

export const runtime = "nodejs";

// สถานะออเดอร์ที่ลูกค้าสั่งจากเครื่องนี้ (ส่ง id ที่จำไว้ในเครื่อง) — คืนเฉพาะออเดอร์ของโต๊ะนี้ ภายใน 12 ชม.
export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const table = await tableByToken(token);
  if (!table) return apiError("ลิงก์นี้ใช้ไม่ได้แล้ว", 404);
  const ids = (new URL(req.url).searchParams.get("ids") ?? "").split(",").filter(Boolean).slice(0, 20);
  if (ids.length === 0) return ok({ orders: [] });
  const orders = await prisma.order.findMany({
    where: { id: { in: ids }, tableId: table.id, source: "qr", createdAt: { gte: new Date(Date.now() - 12 * 3600 * 1000) } },
    select: { id: true, number: true, queueNo: true, status: true, kitchenStatus: true, total: true, payIntent: true, payClaimedAt: true, items: { select: { name: true, nameEn: true, qty: true } } },
    orderBy: { number: "desc" },
  });
  return ok({ orders });
}
