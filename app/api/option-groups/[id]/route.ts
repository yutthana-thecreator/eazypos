import { prisma } from "@/lib/db";
import { apiError, readJson, requireApi } from "@/lib/context";
import { fail, ok } from "@/lib/http";
import { parseGroupInput } from "@/lib/options";

export const runtime = "nodejs";

type P = { params: Promise<{ id: string }> };

// แก้กลุ่มตัวเลือก — ตั้งตัวเลือกใหม่ทั้งชุด (บิลเก่าไม่กระทบ เพราะบิลเก็บข้อความตัวเลือกไว้แล้ว)
export async function PATCH(req: Request, { params }: P) {
  const g = await requireApi("manage");
  if (g.error) return g.error;
  try {
    const { id } = await params;
    const d = parseGroupInput(await readJson(req));
    const found = await prisma.optionGroup.findFirst({ where: { id, shopId: g.ctx.shop.id }, select: { id: true } });
    if (!found) return apiError("ไม่พบกลุ่มตัวเลือก", 404);
    await prisma.$transaction([
      prisma.optionGroup.update({ where: { id }, data: { name: d.name, nameEn: d.nameEn, required: d.required, maxSelect: d.maxSelect } }),
      prisma.option.deleteMany({ where: { groupId: id } }),
      prisma.option.createMany({ data: d.options.map((o, i) => ({ ...o, groupId: id, sortOrder: i })) }),
    ]);
    return ok();
  } catch (e) {
    return fail(e);
  }
}

// ลบกลุ่ม — เมนูที่ใช้กลุ่มนี้จะไม่มีตัวเลือกนี้อีก
export async function DELETE(_req: Request, { params }: P) {
  const g = await requireApi("manage");
  if (g.error) return g.error;
  try {
    const { id } = await params;
    const r = await prisma.optionGroup.deleteMany({ where: { id, shopId: g.ctx.shop.id } });
    if (r.count === 0) return apiError("ไม่พบกลุ่มตัวเลือก", 404);
    return ok();
  } catch (e) {
    return fail(e);
  }
}
