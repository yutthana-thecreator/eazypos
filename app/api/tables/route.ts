import { randomBytes } from "crypto";
import { prisma } from "@/lib/db";
import { apiError, readJson, requireApi, str } from "@/lib/context";
import { fail, ok } from "@/lib/http";
import { getPlan } from "@/lib/plans";

export const runtime = "nodejs";

const newTableToken = () => randomBytes(12).toString("base64url");

// เพิ่มโต๊ะ/จุดสั่ง — ส่ง names ได้หลายชื่อในครั้งเดียว
export async function POST(req: Request) {
  const g = await requireApi("manage");
  if (g.error) return g.error;
  const { shop, org } = g.ctx;
  try {
    const b = await readJson(req);
    const names = (Array.isArray(b.names) ? b.names : [b.name]).map((n) => str(n, 30)).filter(Boolean).slice(0, 100);
    if (names.length === 0) return apiError("กรอกชื่อโต๊ะ");
    const plan = getPlan(org.plan);
    const have = await prisma.diningTable.count({ where: { shopId: shop.id } });
    if (have + names.length > plan.maxTables) {
      return apiError(`แพ็ก${plan.name.th}สร้างโต๊ะ/จุดสั่งได้ ${plan.maxTables} จุดต่อร้าน (มีแล้ว ${have}) — อัปเกรดแพ็กเพื่อเพิ่ม`, 409, "plan_limit");
    }
    const last = await prisma.diningTable.aggregate({ where: { shopId: shop.id }, _max: { sortOrder: true } });
    const base = last._max.sortOrder ?? 0;
    await prisma.diningTable.createMany({
      data: names.map((name, i) => ({ shopId: shop.id, name, token: newTableToken(), sortOrder: base + (i + 1) * 10 })),
    });
    return ok();
  } catch (e) {
    return fail(e);
  }
}
