import { prisma } from "@/lib/db";
import { readJson, requireApi } from "@/lib/context";
import { fail, ok } from "@/lib/http";
import { parseGroupInput } from "@/lib/options";

export const runtime = "nodejs";

// เพิ่มกลุ่มตัวเลือก (เช่น ความหวาน: หวานน้อย/ปกติ/หวานมาก · ขนาด: ปกติ/ใหญ่ +10)
export async function POST(req: Request) {
  const g = await requireApi("manage");
  if (g.error) return g.error;
  try {
    const d = parseGroupInput(await readJson(req));
    const last = await prisma.optionGroup.aggregate({ where: { shopId: g.ctx.shop.id }, _max: { sortOrder: true } });
    const grp = await prisma.optionGroup.create({
      data: {
        shopId: g.ctx.shop.id, name: d.name, nameEn: d.nameEn, required: d.required, maxSelect: d.maxSelect, sortOrder: (last._max.sortOrder ?? 0) + 10,
        options: { create: d.options.map((o, i) => ({ ...o, sortOrder: i })) },
      },
    });
    return ok({ id: grp.id });
  } catch (e) {
    return fail(e);
  }
}
