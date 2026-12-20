import { prisma } from "@/lib/db";
import { apiError, readJson, requireApi, str } from "@/lib/context";
import { fail, ok, orderQuota } from "@/lib/http";
import { after } from "next/server";
import { createOrder, parseLines, payOrders, PAYMENT_METHODS, type PaymentMethod } from "@/lib/orders";
import { autoPrintEnabled, autoPrintOrders } from "@/lib/autoPrint";

export const runtime = "nodejs";

// สร้างออเดอร์จากหน้าขาย
//   ไม่ส่ง pay  = เปิดบิลไว้ (จ่ายทีหลัง) → เข้าครัวทันที
//   ส่ง pay     = ขายแล้วรับเงินเลย (สร้าง + รับเงินใน transaction เดียว — ไม่มีบิลค้างถ้ารับเงินไม่ผ่าน)
export async function POST(req: Request) {
  const g = await requireApi("sell");
  if (g.error) return g.error;
  const { shop, actorName } = g.ctx;
  try {
    const quota = await orderQuota(g.ctx.org, shop.id);
    if (quota) return apiError(quota, 409, "plan_limit");
    const b = await readJson(req);
    const lines = parseLines(b.lines, true);

    let table: { id: string; name: string } | null = null;
    const tableId = str(b.tableId, 40);
    if (tableId) {
      table = await prisma.diningTable.findFirst({ where: { id: tableId, shopId: shop.id }, select: { id: true, name: true } });
      if (!table) return apiError("ไม่พบโต๊ะ", 404);
    }

    const pay = b.pay && typeof b.pay === "object" ? (b.pay as Record<string, unknown>) : null;
    let method: PaymentMethod | null = null;
    if (pay) {
      method = str(pay.method, 20) as PaymentMethod;
      if (!PAYMENT_METHODS.includes(method)) return apiError("วิธีชำระเงินไม่ถูกต้อง");
    }

    const result = await prisma.$transaction(async (tx) => {
      const order = await createOrder(tx, {
        shop,
        lines,
        source: "pos",
        fromCustomer: false,
        table,
        tableName: str(b.tableName, 30),
        note: str(b.note, 200),
        staffName: actorName,
      });
      if (!pay || !method) return { orderId: order.id, number: order.number, queueNo: order.queueNo, total: order.total, change: null as number | null, paid: false };
      const paid = await payOrders(tx, {
        shopId: shop.id,
        orderIds: [order.id],
        method,
        discount: Number(pay.discount) || 0,
        cashReceived: pay.cashReceived === undefined || pay.cashReceived === null || pay.cashReceived === "" ? null : Number(pay.cashReceived),
        staffName: actorName,
      });
      return { orderId: order.id, number: order.number, queueNo: order.queueNo, total: paid.total, change: paid.change, paid: true };
    });
    // ร้านที่ตั้งเครื่องพิมพ์ PrintNode ไว้ → พิมพ์ใบออเดอร์อัตโนมัติ (หลังตอบหน้าจอแล้ว ไม่ทำให้ขายช้า)
    if (autoPrintEnabled(shop.id)) after(() => autoPrintOrders(shop.id, [result.orderId]));
    return ok(result);
  } catch (e) {
    return fail(e);
  }
}
