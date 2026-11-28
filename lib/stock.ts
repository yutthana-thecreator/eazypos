// สต็อก — รับเข้า / เบิกใช้ / ปรับยอด (การตัดจากการขายอยู่ที่ lib/orders.ts applyStock)
import { Prisma } from "@prisma/client";
import { round2 } from "./money";
import { OrderError } from "./orders";

type Tx = Prisma.TransactionClient;

export const STOCK_MOVES = ["receive", "use", "adjust"] as const;
export type StockMove = (typeof STOCK_MOVES)[number];

/**
 * receive = รับเข้า (+qty) · use = เบิกใช้/เสีย/หาย (−qty) · adjust = นับจริงได้ qty (ตั้งยอดใหม่)
 * ล็อกแถวก่อนอ่าน — ปรับพร้อมกับการขายแล้วยอดไม่เพี้ยน
 */
export async function moveStock(
  tx: Tx,
  m: { shopId: string; stockItemId: string; type: StockMove; qty: number; note: string; byName: string },
) {
  const rows = await tx.$queryRaw<{ qty: number }[]>`
    SELECT "qty" FROM "StockItem" WHERE "id" = ${m.stockItemId} AND "shopId" = ${m.shopId} FOR UPDATE`;
  if (!rows[0]) throw new OrderError("ไม่พบรายการสต็อก", 404);
  const current = rows[0].qty;
  const qty = round2(m.qty);
  if (m.type !== "adjust" && qty <= 0) throw new OrderError("จำนวนต้องมากกว่า 0");
  const delta = m.type === "receive" ? qty : m.type === "use" ? -qty : round2(qty - current);
  const balanceAfter = round2(current + delta);
  await tx.stockItem.update({ where: { id: m.stockItemId }, data: { qty: balanceAfter } });
  await tx.stockLog.create({
    data: { shopId: m.shopId, stockItemId: m.stockItemId, type: m.type, delta, balanceAfter, note: m.note.trim().slice(0, 120), byName: m.byName },
  });
  return balanceAfter;
}

/** เหลือน้อย = ตั้งจุดเตือนไว้ (> 0) และคงเหลือไม่เกินจุดเตือน · ติดลบถือว่าเหลือน้อยเสมอ */
export function isLow(item: { qty: number; lowThreshold: number }): boolean {
  return item.qty < 0 || (item.lowThreshold > 0 && item.qty <= item.lowThreshold);
}
