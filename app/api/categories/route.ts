import { prisma } from "@/lib/db";
import { apiError, readJson, requireApi, str } from "@/lib/context";
import { fail, ok } from "@/lib/http";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const g = await requireApi("manage");
  if (g.error) return g.error;
  try {
    const b = await readJson(req);
    const name = str(b.name, 60);
    if (!name) return apiError("กรอกชื่อหมวด");
    const last = await prisma.category.aggregate({ where: { shopId: g.ctx.shop.id }, _max: { sortOrder: true } });
    const c = await prisma.category.create({
      data: { shopId: g.ctx.shop.id, name, nameEn: str(b.nameEn, 60), sortOrder: (last._max.sortOrder ?? 0) + 10 },
    });
    return ok({ id: c.id });
  } catch (e) {
    return fail(e);
  }
}
