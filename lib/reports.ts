// รายงานยอดขาย + กำไร — นับเฉพาะบิลที่ status = paid ตามวันที่รับเงิน (paidDate เวลาไทย)
import { prisma } from "./db";
import { round2 } from "./money";

export type SalesReport = {
  from: string;
  to: string;
  orders: number;
  subtotal: number;
  discount: number;
  total: number;
  avgBill: number;
  byMethod: { method: string; orders: number; total: number }[];
  byDay: { date: string; orders: number; total: number }[];
  byHour: { hour: number; orders: number; total: number }[];
  /** แยกตามคนเปิดบิล (Order.staffName) · "" = ไม่ระบุ */
  byStaff: { name: string; orders: number; discount: number; total: number }[];
  topItems: { name: string; qty: number; amount: number; cost: number }[];
  voids: { orders: number; amount: number };
  /** ต้นทุนสินค้าที่ขาย (จากต้นทุนต่อหน่วยที่ตั้งไว้ในสินค้า) */
  itemCost: number;
};

const n = (v: unknown) => round2(Number(v ?? 0));

export async function salesReport(shopId: string, from: string, to: string): Promise<SalesReport> {
  const paid = { shopId, status: "paid", paidDate: { gte: from, lte: to } };

  const [agg, byMethod, byDay, byHour, topItems, voids, byStaff] = await Promise.all([
    prisma.order.aggregate({ where: paid, _count: { _all: true }, _sum: { subtotal: true, discount: true, total: true } }),
    prisma.order.groupBy({ by: ["paymentMethod"], where: paid, _count: { _all: true }, _sum: { total: true } }),
    prisma.order.groupBy({ by: ["paidDate"], where: paid, _count: { _all: true }, _sum: { total: true }, orderBy: { paidDate: "asc" } }),
    prisma.$queryRaw<{ hour: number; orders: bigint; total: number }[]>`
      SELECT EXTRACT(HOUR FROM ("paidAt" AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Bangkok'))::int AS "hour",
             COUNT(*) AS "orders", COALESCE(SUM("total"), 0)::float8 AS "total"
      FROM "Order"
      WHERE "shopId" = ${shopId} AND "status" = 'paid' AND "paidDate" >= ${from} AND "paidDate" <= ${to}
      GROUP BY 1 ORDER BY 1`,
    prisma.$queryRaw<{ name: string; qty: bigint; amount: number; cost: number }[]>`
      SELECT i."name" AS "name", SUM(i."qty") AS "qty",
             SUM(i."price" * i."qty")::float8 AS "amount", SUM(i."cost" * i."qty")::float8 AS "cost"
      FROM "OrderItem" i JOIN "Order" o ON o."id" = i."orderId"
      WHERE o."shopId" = ${shopId} AND o."status" = 'paid' AND o."paidDate" >= ${from} AND o."paidDate" <= ${to}
      GROUP BY i."name" ORDER BY "amount" DESC LIMIT 200`,
    prisma.order.aggregate({
      where: { shopId, status: "void", businessDate: { gte: from, lte: to } },
      _count: { _all: true },
      _sum: { subtotal: true },
    }),
    prisma.order.groupBy({ by: ["staffName"], where: paid, _count: { _all: true }, _sum: { discount: true, total: true } }),
  ]);

  const orders = agg._count._all;
  const total = n(agg._sum.total);
  const items = topItems.map((r) => ({ name: r.name, qty: Number(r.qty), amount: n(r.amount), cost: n(r.cost) }));
  return {
    from,
    to,
    orders,
    subtotal: n(agg._sum.subtotal),
    discount: n(agg._sum.discount),
    total,
    avgBill: orders ? round2(total / orders) : 0,
    byMethod: byMethod
      .map((r) => ({ method: r.paymentMethod ?? "-", orders: r._count._all, total: n(r._sum.total) }))
      .sort((a, b) => b.total - a.total),
    byDay: byDay.map((r) => ({ date: r.paidDate ?? "", orders: r._count._all, total: n(r._sum.total) })),
    byHour: byHour.map((r) => ({ hour: r.hour, orders: Number(r.orders), total: n(r.total) })),
    byStaff: byStaff
      .map((r) => ({ name: r.staffName, orders: r._count._all, discount: n(r._sum.discount), total: n(r._sum.total) }))
      .sort((a, b) => b.total - a.total),
    topItems: items,
    voids: { orders: voids._count._all, amount: n(voids._sum.subtotal) },
    itemCost: round2(items.reduce((s, i) => s + i.cost, 0)),
  };
}

// หมวดบัญชีตั้งต้น — เก็บในฐานข้อมูลเป็นรหัส (key) แสดงผลตามภาษา
export const EXPENSE_CATEGORIES: { key: string; th: string; en: string }[] = [
  { key: "ingredients", th: "วัตถุดิบ/สินค้า", en: "Ingredients / goods" },
  { key: "wages", th: "ค่าแรง", en: "Wages" },
  { key: "rent", th: "ค่าเช่า", en: "Rent" },
  { key: "utilities", th: "ค่าน้ำ-ไฟ-เน็ต", en: "Utilities" },
  { key: "equipment", th: "อุปกรณ์/ซ่อมบำรุง", en: "Equipment / repairs" },
  { key: "marketing", th: "การตลาด", en: "Marketing" },
  { key: "fees", th: "ค่าธรรมเนียม", en: "Fees" },
  { key: "other", th: "อื่น ๆ", en: "Other" },
];

export const INCOME_CATEGORIES: { key: string; th: string; en: string }[] = [
  { key: "other_income", th: "รายรับอื่น", en: "Other income" },
  { key: "capital", th: "เงินทุน/เติมเงิน", en: "Capital added" },
];

export function categoryLabel(key: string, en: boolean): string {
  const c = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES].find((x) => x.key === key);
  return c ? (en ? c.en : c.th) : key;
}

export type ProfitReport = {
  sales: number;
  otherIncome: number;
  expense: number;
  profit: number;
  byCategory: { type: string; category: string; amount: number }[];
};

/** กำไร = ยอดขาย + รายรับอื่น − รายจ่ายที่กรอก (ไม่หักต้นทุนสินค้าซ้ำ — ค่าวัตถุดิบถือว่ากรอกเป็นรายจ่ายแล้ว) */
export async function profitReport(shopId: string, from: string, to: string): Promise<ProfitReport> {
  const [sales, groups] = await Promise.all([
    prisma.order.aggregate({ where: { shopId, status: "paid", paidDate: { gte: from, lte: to } }, _sum: { total: true } }),
    prisma.accountEntry.groupBy({ by: ["type", "category"], where: { shopId, date: { gte: from, lte: to } }, _sum: { amount: true } }),
  ]);
  const byCategory = groups
    .map((g) => ({ type: g.type, category: g.category, amount: n(g._sum.amount) }))
    .sort((a, b) => b.amount - a.amount);
  const expense = round2(byCategory.filter((g) => g.type === "expense").reduce((s, g) => s + g.amount, 0));
  const otherIncome = round2(byCategory.filter((g) => g.type === "income").reduce((s, g) => s + g.amount, 0));
  const salesTotal = n(sales._sum.total);
  return { sales: salesTotal, otherIncome, expense, profit: round2(salesTotal + otherIncome - expense), byCategory };
}
