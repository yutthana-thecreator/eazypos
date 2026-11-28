import { prisma } from "@/lib/db";
import { apiError, readJson, requireApi, str } from "@/lib/context";
import { fail, ok } from "@/lib/http";
import { voidOrder } from "@/lib/orders";

export const runtime = "nodejs";

// ยกเลิกบิล (เจ้าของ/ผู้จัดการเท่านั้น) — ต้องใส่เหตุผล · คืนสต็อกอัตโนมัติ
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireApi("voidOrder");
  if (g.error) return g.error;
  try {
    const { id } = await params;
    const reason = str((await readJson(req)).reason, 200);
    if (!reason) return apiError("กรอกเหตุผลที่ยกเลิก");
    await prisma.$transaction((tx) => voidOrder(tx, { shopId: g.ctx.shop.id, orderId: id, reason, byName: g.ctx.actorName }));
    return ok();
  } catch (e) {
    return fail(e);
  }
}
