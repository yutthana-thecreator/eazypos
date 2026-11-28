import { prisma } from "@/lib/db";
import { apiError, requireApi } from "@/lib/context";
import { fail, ok } from "@/lib/http";

export const runtime = "nodejs";

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireApi("manage");
  if (g.error) return g.error;
  try {
    const { id } = await params;
    const r = await prisma.accountEntry.deleteMany({ where: { id, shopId: g.ctx.shop.id } });
    if (r.count === 0) return apiError("ไม่พบรายการ", 404);
    return ok();
  } catch (e) {
    return fail(e);
  }
}
