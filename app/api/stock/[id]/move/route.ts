import { prisma } from "@/lib/db";
import { apiError, readJson, requireApi, str } from "@/lib/context";
import { fail, ok } from "@/lib/http";
import { moveStock, STOCK_MOVES, type StockMove } from "@/lib/stock";

export const runtime = "nodejs";

type P = { params: Promise<{ id: string }> };

// ประวัติ 50 รายการล่าสุดของรายการสต็อกนี้
export async function GET(_req: Request, { params }: P) {
  const g = await requireApi("manage");
  if (g.error) return g.error;
  const { id } = await params;
  const logs = await prisma.stockLog.findMany({
    where: { stockItemId: id, shopId: g.ctx.shop.id },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: { id: true, type: true, delta: true, balanceAfter: true, note: true, byName: true, createdAt: true },
  });
  return ok({ logs });
}

// รับเข้า / เบิกใช้ / ปรับยอด
export async function POST(req: Request, { params }: P) {
  const g = await requireApi("manage");
  if (g.error) return g.error;
  const { shop, actorName } = g.ctx;
  try {
    const { id } = await params;
    const b = await readJson(req);
    const type = str(b.type, 10) as StockMove;
    if (!STOCK_MOVES.includes(type)) return apiError("ประเภทไม่ถูกต้อง");
    const qty = Number(b.qty);
    if (!Number.isFinite(qty) || qty < 0 || qty > 1_000_000) return apiError("จำนวนไม่ถูกต้อง");
    const balance = await prisma.$transaction((tx) => moveStock(tx, { shopId: shop.id, stockItemId: id, type, qty, note: str(b.note, 120), byName: actorName }));
    return ok({ qty: balance });
  } catch (e) {
    return fail(e);
  }
}
