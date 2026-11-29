import { prisma } from "@/lib/db";
import { requireApi } from "@/lib/context";
import { ok } from "@/lib/http";
import { addDays, bkkDate } from "@/lib/dates";
import { can } from "@/lib/roles";
import { round2 } from "@/lib/money";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// ข้อมูลสั้น ๆ ให้น้อง Ezy ทักผู้ใช้: ของใกล้หมด (ทุกคนที่ขายได้) · ยอดวันนี้เทียบค่าเฉลี่ย 7 วัน (เฉพาะคนที่ดูรายงานได้)
export async function GET() {
  const g = await requireApi("sell");
  if (g.error) return g.error;
  const shopId = g.ctx.shop.id;
  const lowRows = await prisma.$queryRaw<{ name: string }[]>`
    SELECT "name" FROM "StockItem"
    WHERE "shopId" = ${shopId} AND ("qty" < 0 OR ("lowThreshold" > 0 AND "qty" <= "lowThreshold"))
    ORDER BY "qty" ASC LIMIT 5`;
  const lowCount = lowRows.length < 5 ? lowRows.length
    : (await prisma.$queryRaw<{ n: bigint }[]>`SELECT COUNT(*) AS "n" FROM "StockItem" WHERE "shopId" = ${shopId} AND ("qty" < 0 OR ("lowThreshold" > 0 AND "qty" <= "lowThreshold"))`).map((r) => Number(r.n))[0] ?? 0;

  let sales: { today: number; orders: number; avg7: number } | null = null;
  if (can(g.ctx.role, "manage")) {
    const today = bkkDate();
    const [t, prev] = await Promise.all([
      prisma.order.aggregate({ where: { shopId, status: "paid", paidDate: today }, _count: { _all: true }, _sum: { total: true } }),
      prisma.order.aggregate({ where: { shopId, status: "paid", paidDate: { gte: addDays(today, -7), lte: addDays(today, -1) } }, _sum: { total: true } }),
    ]);
    sales = { today: round2(t._sum.total ?? 0), orders: t._count._all, avg7: round2((prev._sum.total ?? 0) / 7) };
  }
  return ok({ low: lowRows.map((r) => r.name), lowCount, sales, hour: Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: "Asia/Bangkok" }).format(new Date())) });
}
