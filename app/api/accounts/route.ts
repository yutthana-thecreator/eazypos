import { prisma } from "@/lib/db";
import { apiError, readJson, requireApi, str } from "@/lib/context";
import { fail, ok } from "@/lib/http";
import { isValidYmd } from "@/lib/dates";
import { parseMoney } from "@/lib/money";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "@/lib/reports";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const g = await requireApi("manage");
  if (g.error) return g.error;
  try {
    const b = await readJson(req);
    const type = b.type === "income" ? "income" : "expense";
    const category = str(b.category, 40);
    const allowed = (type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((c) => c.key);
    if (!allowed.includes(category)) return apiError("หมวดไม่ถูกต้อง");
    if (!isValidYmd(b.date)) return apiError("วันที่ไม่ถูกต้อง");
    const amount = parseMoney(b.amount, 100_000_000);
    if (amount === null || amount <= 0) return apiError("จำนวนเงินไม่ถูกต้อง");
    const e = await prisma.accountEntry.create({
      data: { shopId: g.ctx.shop.id, date: b.date, type, category, amount, note: str(b.note, 200), byName: g.ctx.actorName },
    });
    return ok({ id: e.id });
  } catch (e) {
    return fail(e);
  }
}
