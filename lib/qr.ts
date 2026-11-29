// หน้าลูกค้าสแกน QR — หาโต๊ะ/ร้านจากโทเคนในลิงก์ + ตรวจว่าร้านยังเปิดรับออเดอร์ทางนี้
import { prisma } from "./db";
import { effectivePlan } from "./plans";

/** null = ลิงก์ใช้ไม่ได้ (โทเคนผิด / โต๊ะถูกปิด / ร้านปิด QR / บัญชีถูกระงับ / แพ็กฟรีแต่โต๊ะหรือสาขาเกินลิมิต) */
export async function tableByToken(token: string) {
  if (!token || token.length > 64) return null;
  const table = await prisma.diningTable.findUnique({
    where: { token },
    include: { shop: { include: { organization: true } } },
  });
  if (!table || !table.active) return null;
  const { shop } = table;
  if (!shop.qrOrdering || shop.organization.suspended) return null;
  const plan = effectivePlan(shop.organization);
  if (plan.id === "free") {
    // แพ็กฟรี: ใช้ได้เฉพาะสาขาแรกและโต๊ะแรก ๆ ตามลิมิต (ของที่เกินยังอยู่ กลับมาใช้ได้เมื่อจ่าย)
    const shops = await prisma.shop.findMany({ where: { orgId: shop.orgId }, orderBy: { createdAt: "asc" }, take: plan.maxShops, select: { id: true } });
    if (!shops.some((s) => s.id === shop.id)) return null;
    const tables = await prisma.diningTable.findMany({ where: { shopId: shop.id }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], take: plan.maxTables, select: { id: true } });
    if (!tables.some((t) => t.id === table.id)) return null;
  }
  return table;
}

/** ออเดอร์ QR ที่รอรับได้พร้อมกันต่อโต๊ะ — กันกดสั่งรัว ๆ */
export const MAX_PENDING_PER_TABLE = 5;
