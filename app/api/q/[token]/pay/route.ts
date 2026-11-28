import { prisma } from "@/lib/db";
import { apiError, readJson, str } from "@/lib/context";
import { fail, ok } from "@/lib/http";
import { promptPayQrDataUrl, validPromptpayId } from "@/lib/promptpay";
import { tableByToken } from "@/lib/qr";

export const runtime = "nodejs";

type P = { params: Promise<{ token: string }> };

// ลูกค้า (ไม่ต้องล็อกอิน — สิทธิ์มาจากโทเคนโต๊ะ) จัดการออเดอร์แบบจ่ายก่อนของโต๊ะตัวเองที่ยังรอร้านรับ
async function findPrepayOrder(token: string, orderId: string) {
  const table = await tableByToken(token);
  if (!table) return { error: apiError("ลิงก์นี้ใช้ไม่ได้แล้ว กรุณาแจ้งพนักงาน", 404) } as const;
  const order = await prisma.order.findFirst({
    where: { id: orderId, tableId: table.id, shopId: table.shopId, source: "qr", payIntent: { not: null } },
    select: { id: true, number: true, status: true, kitchenStatus: true, total: true, payIntent: true },
  });
  if (!order) return { error: apiError("ไม่พบออเดอร์", 404) } as const;
  return { table, order } as const;
}

const waitingPay = (o: { status: string; kitchenStatus: string }) => o.status === "open" && o.kitchenStatus === "pending";

// QR PromptPay ของร้าน ตามยอดออเดอร์ (คำนวณฝั่งเซิร์ฟเวอร์ ไม่เชื่อยอดจากหน้าจอ)
export async function GET(req: Request, { params }: P) {
  try {
    const { token } = await params;
    const f = await findPrepayOrder(token, str(new URL(req.url).searchParams.get("orderId"), 40));
    if ("error" in f) return f.error;
    const { table, order } = f;
    if (!waitingPay(order)) return apiError("ออเดอร์นี้ชำระหรือปิดไปแล้ว", 409);
    if (order.payIntent !== "promptpay" || !validPromptpayId(table.shop.promptpayId)) return apiError("ออเดอร์นี้ไม่ได้เลือกจ่ายผ่าน PromptPay", 409);
    return ok({ qrDataUrl: await promptPayQrDataUrl(table.shop.promptpayId, order.total), amount: order.total, number: order.number });
  } catch (e) {
    return fail(e);
  }
}

// action: claim = ลูกค้ากด "โอนแล้ว" · cash = เปลี่ยนเป็นจ่ายเงินสดที่เคาน์เตอร์ · promptpay = เปลี่ยนเป็น PromptPay · cancel = ยกเลิกออเดอร์ (ยังไม่จ่าย)
export async function POST(req: Request, { params }: P) {
  try {
    const { token } = await params;
    const b = await readJson(req);
    const f = await findPrepayOrder(token, str(b.orderId, 40));
    if ("error" in f) return f.error;
    const { table, order } = f;
    const action = str(b.action, 20);
    // เงื่อนไข status/kitchenStatus ใส่ใน where ด้วย → ถ้าพนักงานกดรับเงินไปพร้อมกัน คำสั่งนี้จะไม่มีผล (count = 0)
    const where = { id: order.id, status: "open", kitchenStatus: "pending" };
    let r: { count: number };
    if (action === "claim") {
      if (order.payIntent !== "promptpay") return apiError("ออเดอร์นี้ไม่ได้เลือกจ่ายผ่าน PromptPay", 409);
      r = await prisma.order.updateMany({ where, data: { payClaimedAt: new Date() } });
    } else if (action === "cash") {
      r = await prisma.order.updateMany({ where, data: { payIntent: "cash", payClaimedAt: null } });
    } else if (action === "promptpay") {
      if (!validPromptpayId(table.shop.promptpayId)) return apiError("ร้านยังไม่เปิดรับ PromptPay", 409);
      r = await prisma.order.updateMany({ where, data: { payIntent: "promptpay", payClaimedAt: null } });
    } else if (action === "cancel") {
      // ยังไม่ได้รับออเดอร์ = ยังไม่ตัดสต็อก ไม่ต้องคืน · แจ้งโอนแล้วยกเลิกเองไม่ได้ (เงินอาจเข้าแล้ว ต้องให้ร้านจัดการ/คืนเงิน)
      r = await prisma.order.updateMany({ where: { ...where, payClaimedAt: null }, data: { status: "void", kitchenStatus: "none", voidReason: "ลูกค้ายกเลิกก่อนชำระเงิน", voidedAt: new Date(), voidedBy: "ลูกค้า (QR)" } });
    } else {
      return apiError("คำสั่งไม่ถูกต้อง");
    }
    if (r.count === 0) return apiError(action === "cancel" ? "ยกเลิกเองไม่ได้แล้ว (ร้านรับออเดอร์หรือแจ้งโอนไปแล้ว) — กรุณาติดต่อพนักงาน" : "ร้านรับออเดอร์นี้ไปแล้ว — ติดต่อพนักงาน", 409);
    return ok();
  } catch (e) {
    return fail(e);
  }
}
