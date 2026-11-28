import { prisma } from "@/lib/db";
import { requireApi } from "@/lib/context";
import { bkkDate, bkkTime, readRange } from "@/lib/dates";

export const runtime = "nodejs";

const cell = (v: unknown) => {
  let s = String(v ?? "");
  // กันสูตรใน Excel (CSV injection): ค่าที่ขึ้นต้นด้วย = + - @ ใส่ ' นำหน้า
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
};

// ส่งออกบิลที่รับเงินแล้วในช่วงวันที่ เป็น CSV (เปิดใน Excel ได้ — มี BOM ให้อ่านภาษาไทยถูก)
export async function GET(req: Request) {
  const g = await requireApi("manage");
  if (g.error) return g.error;
  const q = new URL(req.url).searchParams;
  const { from, to } = readRange(q.get("from"), q.get("to"), 92);
  const orders = await prisma.order.findMany({
    where: { shopId: g.ctx.shop.id, status: "paid", paidDate: { gte: from, lte: to } },
    include: { items: true },
    orderBy: { number: "asc" },
    take: 20000,
  });
  const rows = [
    ["วันที่", "เวลา", "เลขบิล", "โต๊ะ", "ช่องทาง", "รายการ", "ยอดก่อนลด", "ส่วนลด", "ยอดสุทธิ", "ชำระด้วย", "พนักงาน"].map(cell).join(","),
    ...orders.map((o) =>
      [
        o.paidDate ?? bkkDate(o.createdAt),
        o.paidAt ? bkkTime(o.paidAt) : "",
        o.number,
        o.tableName,
        o.source,
        o.items.map((i) => `${i.name} x${i.qty}`).join(" | "),
        o.subtotal,
        o.discount,
        o.total,
        o.paymentMethod ?? "",
        o.staffName,
      ].map(cell).join(","),
    ),
  ];
  return new Response("﻿" + rows.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="eazypos-sales-${from}_${to}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
