// หน้าลูกค้าสแกน QR — หาโต๊ะ/ร้านจากโทเคนในลิงก์ + ตรวจว่าร้านยังเปิดรับออเดอร์ทางนี้
import { prisma } from "./db";
import { isActiveSubscription } from "./plans";

/** null = ลิงก์ใช้ไม่ได้ (โทเคนผิด / โต๊ะถูกปิด / ร้านปิด QR / บัญชีถูกระงับหรือแพ็กหมดอายุ) */
export async function tableByToken(token: string) {
  if (!token || token.length > 64) return null;
  const table = await prisma.diningTable.findUnique({
    where: { token },
    include: { shop: { include: { organization: true } } },
  });
  if (!table || !table.active) return null;
  const { shop } = table;
  if (!shop.qrOrdering || shop.organization.suspended || !isActiveSubscription(shop.organization)) return null;
  return table;
}

/** ออเดอร์ QR ที่รอรับได้พร้อมกันต่อโต๊ะ — กันกดสั่งรัว ๆ */
export const MAX_PENDING_PER_TABLE = 5;
