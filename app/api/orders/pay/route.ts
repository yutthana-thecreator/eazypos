import { prisma } from "@/lib/db";
import { apiError, readJson, requireApi, str } from "@/lib/context";
import { fail, ok } from "@/lib/http";
import { after } from "next/server";
import { acceptAndPay, payOrders, PAYMENT_METHODS, type PaymentMethod } from "@/lib/orders";
import { autoPrintEnabled, autoPrintOrders } from "@/lib/autoPrint";

export const runtime = "nodejs";

// รับเงินบิลที่เปิดไว้ — 1 บิล หรือหลายบิลรวมกัน (ทั้งโต๊ะ)
export async function POST(req: Request) {
  const g = await requireApi("sell");
  if (g.error) return g.error;
  const { shop, actorName } = g.ctx;
  try {
    const b = await readJson(req);
    const orderIds = Array.isArray(b.orderIds) ? b.orderIds.filter((x): x is string => typeof x === "string") : [];
    const method = str(b.method, 20) as PaymentMethod;
    if (!PAYMENT_METHODS.includes(method)) return apiError("วิธีชำระเงินไม่ถูกต้อง");
    const cashReceived = b.cashReceived === undefined || b.cashReceived === null || b.cashReceived === "" ? null : Number(b.cashReceived);
    // ออเดอร์ QR ที่รอรับ (ลูกค้าจ่ายก่อน) → รับเงินและส่งครัวในขั้นเดียว
    if (b.acceptFirst === true) {
      if (orderIds.length !== 1) return apiError("เลือกออเดอร์ที่จะรับเงิน");
      const r = await prisma.$transaction((tx) =>
        acceptAndPay(tx, { shop, orderId: orderIds[0], method, discount: Number(b.discount) || 0, cashReceived, staffName: actorName }),
      );
      if (autoPrintEnabled(shop.id)) after(() => autoPrintOrders(shop.id, [orderIds[0]]));
      return ok(r);
    }
    const result = await prisma.$transaction((tx) =>
      payOrders(tx, {
        shopId: shop.id,
        orderIds,
        method,
        discount: Number(b.discount) || 0,
        cashReceived: b.cashReceived === undefined || b.cashReceived === null || b.cashReceived === "" ? null : Number(b.cashReceived),
        staffName: actorName,
      }),
    );
    // บิลจ่ายทีหลัง: ใบออเดอร์ออกไปแล้วตอนเปิดบิล → พิมพ์ใบที่ชำระแล้วอีกใบ (ใบเสร็จ)
    if (autoPrintEnabled(shop.id)) after(() => autoPrintOrders(shop.id, orderIds));
    return ok(result);
  } catch (e) {
    return fail(e);
  }
}
