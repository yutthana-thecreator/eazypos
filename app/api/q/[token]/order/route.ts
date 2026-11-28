import { prisma } from "@/lib/db";
import { apiError, readJson, str } from "@/lib/context";
import { fail, ok } from "@/lib/http";
import { createOrder, parseLines } from "@/lib/orders";
import { MAX_PENDING_PER_TABLE, tableByToken } from "@/lib/qr";
import { rateLimited, recordRate } from "@/lib/rateLimit";

export const runtime = "nodejs";

// ลูกค้าสั่งผ่าน QR (ไม่ต้องล็อกอิน — สิทธิ์มาจากโทเคนโต๊ะในลิงก์)
// ออเดอร์เข้าเป็น "รอรับ" → พนักงานกดรับก่อนจึงเข้าครัวและตัดสต็อก · ราคาอ่านจากฐานข้อมูลเสมอ
export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await params;
    const table = await tableByToken(token);
    if (!table) return apiError("ลิงก์นี้ใช้ไม่ได้แล้ว กรุณาแจ้งพนักงาน", 404);

    if (await rateLimited("qrOrder", table.id)) return apiError("สั่งถี่เกินไป กรุณารอสักครู่หรือแจ้งพนักงาน", 429);
    const waiting = await prisma.order.count({ where: { tableId: table.id, status: "open", kitchenStatus: "pending" } });
    if (waiting >= MAX_PENDING_PER_TABLE) return apiError("มีออเดอร์ของโต๊ะนี้รอพนักงานรับอยู่ กรุณารอสักครู่", 429);

    const b = await readJson(req);
    const lines = parseLines(b.lines, false);
    const order = await prisma.$transaction((tx) =>
      createOrder(tx, { shop: table.shop, lines, source: "qr", fromCustomer: true, table: { id: table.id, name: table.name }, note: str(b.note, 200) }),
    );
    await recordRate("qrOrder", table.id);
    return ok({ orderId: order.id, number: order.number });
  } catch (e) {
    return fail(e);
  }
}
