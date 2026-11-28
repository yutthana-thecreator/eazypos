import { prisma } from "@/lib/db";
import { apiError, readJson, requireApi, str } from "@/lib/context";
import { fail, ok } from "@/lib/http";
import { kitchenAction, KITCHEN_ACTIONS, type KitchenAction } from "@/lib/orders";

export const runtime = "nodejs";

// เปลี่ยนสถานะครัว: accept/reject (ออเดอร์ QR ที่รอรับ) · start · ready · done
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireApi("kitchen");
  if (g.error) return g.error;
  try {
    const { id } = await params;
    const action = str((await readJson(req)).action, 10) as KitchenAction;
    if (!KITCHEN_ACTIONS.includes(action)) return apiError("คำสั่งไม่ถูกต้อง");
    await prisma.$transaction((tx) => kitchenAction(tx, { shop: g.ctx.shop, orderId: id, action, byName: g.ctx.actorName }));
    return ok();
  } catch (e) {
    return fail(e);
  }
}
