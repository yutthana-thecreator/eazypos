import { prisma } from "@/lib/db";
import { apiError, readJson, requireApi, str } from "@/lib/context";
import { fail, ok } from "@/lib/http";
import { round2 } from "@/lib/money";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const g = await requireApi("manage");
  if (g.error) return g.error;
  const { shop, actorName } = g.ctx;
  try {
    const b = await readJson(req);
    const name = str(b.name, 80);
    if (!name) return apiError("กรอกชื่อรายการ");
    const qty = round2(Number(b.qty) || 0);
    const lowThreshold = round2(Number(b.lowThreshold) || 0);
    if (qty < 0 || qty > 1_000_000 || lowThreshold < 0 || lowThreshold > 1_000_000) return apiError("จำนวนไม่ถูกต้อง");
    const item = await prisma.$transaction(async (tx) => {
      const s = await tx.stockItem.create({ data: { shopId: shop.id, name, unit: str(b.unit, 20) || "ชิ้น", qty, lowThreshold } });
      if (qty > 0) {
        await tx.stockLog.create({ data: { shopId: shop.id, stockItemId: s.id, type: "receive", delta: qty, balanceAfter: qty, note: "ยอดเริ่มต้น", byName: actorName } });
      }
      return s;
    });
    return ok({ id: item.id });
  } catch (e) {
    return fail(e);
  }
}
