import { prisma } from "@/lib/db";
import { apiError, readJson, requireApi, str } from "@/lib/context";
import { fail, ok } from "@/lib/http";
import { payOrders, PAYMENT_METHODS, type PaymentMethod } from "@/lib/orders";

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
    return ok(result);
  } catch (e) {
    return fail(e);
  }
}
