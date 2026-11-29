import { randomBytes } from "crypto";
import { prisma } from "@/lib/db";
import { apiError, readJson, requireApi, str } from "@/lib/context";
import { fail, ok, tableLimit } from "@/lib/http";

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
    const limit = await tableLimit(org, shop.id, names.length);
    if (limit) return apiError(limit, 409, "plan_limit");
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
