// ============================================================================
//  ออเดอร์ — สร้าง / รับเงิน / ยกเลิก / สถานะครัว + ตัดสต็อก
//  กฎ: ทุกฟังก์ชันรับ tx (อยู่ใน prisma.$transaction) และกรองด้วย shopId เสมอ
//      ราคา/ชื่อ/ต้นทุน อ่านจากฐานข้อมูลฝั่งเซิร์ฟเวอร์ — ไม่เชื่อค่าที่ส่งมาจากหน้าจอ (ยกเว้นรายการ "ใส่ราคาเอง" ที่หน้าขาย)
//      ก่อนเปลี่ยนสถานะออเดอร์ ล็อกแถวด้วย FOR UPDATE — กดพร้อมกันสองเครื่องไม่รับเงิน/คืนสต็อกซ้ำ
// ============================================================================
import { Prisma } from "@prisma/client";
import { bkkDate } from "./dates";
import { round2 } from "./money";

type Tx = Prisma.TransactionClient;

export { OrderError } from "./orders-error";
import { OrderError } from "./orders-error";
import { applyOptions, loadProductGroups } from "./options";

export const PAYMENT_METHODS = ["cash", "promptpay", "transfer", "card"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export type LineInput = { productId?: string; name?: string; price?: number; qty: number; note: string; optionIds?: string[] };

const MAX_LINES = 100;
const MAX_QTY = 999;
const MAX_PRICE = 1_000_000;

/** ตรวจรูปแบบรายการที่ส่งมา · allowCustom = ยอมรับรายการไม่มี productId (ใส่ชื่อ+ราคาเอง) */
export function parseLines(raw: unknown, allowCustom: boolean): LineInput[] {
  if (!Array.isArray(raw) || raw.length === 0) throw new OrderError("ยังไม่มีรายการ");
  if (raw.length > MAX_LINES) throw new OrderError(`รายการเกิน ${MAX_LINES} บรรทัด`);
  return raw.map((r) => {
    const o = (r ?? {}) as Record<string, unknown>;
    const qty = Number(o.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) throw new OrderError("จำนวนไม่ถูกต้อง");
    const note = String(o.note ?? "").trim().slice(0, 120);
    if (typeof o.productId === "string" && o.productId) {
      const optionIds = Array.isArray(o.optionIds) ? [...new Set(o.optionIds.filter((x): x is string => typeof x === "string").slice(0, 30))] : [];
      return { productId: o.productId, qty, note, optionIds };
    }
    if (!allowCustom) throw new OrderError("รายการไม่ถูกต้อง");
    const name = String(o.name ?? "").trim().slice(0, 80);
    const price = Number(o.price);
    if (!name) throw new OrderError("รายการที่ใส่ราคาเองต้องมีชื่อ");
    if (!Number.isFinite(price) || price < 0 || price > MAX_PRICE) throw new OrderError("ราคาไม่ถูกต้อง");
    return { name, price: round2(price), qty, note };
  });
}

/** เลขออเดอร์ถัดไปของร้าน — เพิ่มในคำสั่งเดียว (atomic) สองเครื่องกดพร้อมกันไม่ได้เลขซ้ำ */
async function nextOrderNumber(tx: Tx, shopId: string): Promise<number> {
  const rows = await tx.$queryRaw<{ orderSeq: number }[]>`
    UPDATE "Shop" SET "orderSeq" = "orderSeq" + 1 WHERE "id" = ${shopId} RETURNING "orderSeq"`;
  if (!rows[0]) throw new OrderError("ไม่พบร้าน", 404);
  return rows[0].orderSeq;
}

/** เลขคิวรายวันของร้าน — ข้ามวัน (เวลาไทย) เริ่มที่ 1 ใหม่ · คำสั่งเดียว (atomic) */
async function nextQueueNo(tx: Tx, shopId: string): Promise<number> {
  const today = bkkDate();
  const rows = await tx.$queryRaw<{ queueSeq: number }[]>`
    UPDATE "Shop" SET "queueSeq" = CASE WHEN "queueDate" = ${today} THEN "queueSeq" + 1 ELSE 1 END, "queueDate" = ${today}
    WHERE "id" = ${shopId} RETURNING "queueSeq"`;
  return rows[0]?.queueSeq ?? 1;
}

/** ล็อกแถวออเดอร์ (ของร้านนี้เท่านั้น) จนจบ transaction */
async function lockOrders(tx: Tx, shopId: string, ids: string[]): Promise<void> {
  await tx.$queryRaw`SELECT "id" FROM "Order" WHERE "id" IN (${Prisma.join(ids)}) AND "shopId" = ${shopId} ORDER BY "id" FOR UPDATE`;
}

/**
 * ตัด/คืนสต็อกตามรายการในออเดอร์ · sign = -1 ขาย · +1 คืน (ยกเลิก)
 * สต็อกติดลบได้ — ไม่บล็อกการขาย (ของจริงอาจมีแต่ยังไม่ได้บันทึกรับเข้า) หน้าสต็อกจะเตือนเอง
 */
async function applyStock(
  tx: Tx,
  o: { shopId: string; orderId: string; orderNumber: number; items: { productId: string | null; qty: number }[]; sign: 1 | -1; byName: string },
): Promise<void> {
  const productIds = [...new Set(o.items.map((i) => i.productId).filter((x): x is string => !!x))];
  if (productIds.length === 0) return;
  const links = await tx.productStock.findMany({
    where: { productId: { in: productIds }, stockItem: { shopId: o.shopId } },
  });
  if (links.length === 0) return;

  const need = new Map<string, number>();
  for (const item of o.items) {
    if (!item.productId) continue;
    for (const l of links) {
      if (l.productId === item.productId) need.set(l.stockItemId, (need.get(l.stockItemId) ?? 0) + item.qty * l.qtyPerSale);
    }
  }
  // เรียงตาม id → ทุก transaction ล็อกแถวสต็อกลำดับเดียวกัน (กัน deadlock)
  for (const stockItemId of [...need.keys()].sort()) {
    const delta = round2(need.get(stockItemId)! * o.sign);
    if (delta === 0) continue;
    const rows = await tx.$queryRaw<{ qty: number }[]>`
      UPDATE "StockItem" SET "qty" = "qty" + ${delta}::float8, "updatedAt" = now() WHERE "id" = ${stockItemId} RETURNING "qty"`;
    await tx.stockLog.create({
      data: {
        shopId: o.shopId,
        stockItemId,
        type: o.sign === -1 ? "sale" : "void",
        delta,
        balanceAfter: rows[0]?.qty ?? 0,
        note: `#${o.orderNumber}`,
        orderId: o.orderId,
        byName: o.byName,
      },
    });
  }
}

export type CreateOrderInput = {
  shop: { id: string; useKitchen: boolean; useQueue?: boolean };
  lines: LineInput[];
  source: "pos" | "qr";
  /** true = ลูกค้าสั่งผ่าน QR: ซ่อนสินค้าที่ไม่ขายผ่าน QR/หมด และรอพนักงานรับออเดอร์ก่อน (ยังไม่ตัดสต็อก) */
  fromCustomer: boolean;
  table?: { id: string; name: string } | null;
  tableName?: string;
  note?: string;
  staffName?: string;
  /** ออเดอร์ QR แบบจ่ายก่อน: วิธีที่ลูกค้าเลือก → พนักงานต้อง "รับเงินและส่งครัว" (กดรับเฉย ๆ ไม่ได้) */
  payIntent?: PayIntent | null;
};

export const PAY_INTENTS = ["promptpay", "cash"] as const;
export type PayIntent = (typeof PAY_INTENTS)[number];

export async function createOrder(tx: Tx, o: CreateOrderInput) {
  const ids = [...new Set(o.lines.map((l) => l.productId).filter((x): x is string => !!x))];
  const products = ids.length
    ? await tx.product.findMany({ where: { id: { in: ids }, shopId: o.shop.id, active: true } })
    : [];
  const byId = new Map(products.map((p) => [p.id, p]));
  const groupsOf = await loadProductGroups(tx, o.shop.id, ids);

  const items = o.lines.map((l) => {
    if (!l.productId) return { productId: null, name: l.name!, nameEn: "", price: l.price!, cost: 0, qty: l.qty, note: l.note, options: "" };
    const p = byId.get(l.productId);
    if (!p) throw new OrderError("มีสินค้าที่ถูกลบหรือปิดการขายแล้ว กรุณาเลือกใหม่", 409);
    if (o.fromCustomer && (!p.showOnQr || p.soldOut)) throw new OrderError(`"${p.name}" หมดหรือปิดรับออเดอร์แล้ว`, 409);
    // ราคาตัวเลือกคำนวณจากฐานข้อมูล · ราคาต่อหน่วย = ราคาเมนู + ตัวเลือก
    const opt = applyOptions(p.name, groupsOf.get(p.id) ?? [], l.optionIds ?? []);
    return { productId: p.id, name: p.name, nameEn: p.nameEn, price: round2(p.price + opt.extra), cost: p.cost, qty: l.qty, note: l.note, options: opt.text };
  });

  const subtotal = round2(items.reduce((s, i) => s + i.price * i.qty, 0));
  const number = await nextOrderNumber(tx, o.shop.id);
  const queueNo = o.shop.useQueue ? await nextQueueNo(tx, o.shop.id) : null;
  const pending = o.fromCustomer;
  const order = await tx.order.create({
    data: {
      shopId: o.shop.id,
      number,
      queueNo,
      businessDate: bkkDate(),
      source: o.source,
      tableId: o.table?.id ?? null,
      tableName: o.table?.name ?? (o.tableName ?? "").trim().slice(0, 30),
      status: "open",
      kitchenStatus: pending ? "pending" : o.shop.useKitchen ? "new" : "none",
      subtotal,
      total: subtotal,
      note: (o.note ?? "").trim().slice(0, 200),
      staffName: o.staffName ?? "",
      payIntent: pending ? (o.payIntent ?? null) : null,
      stockDeducted: !pending,
      items: { create: items },
    },
    include: { items: true },
  });
  if (!pending) {
    await applyStock(tx, { shopId: o.shop.id, orderId: order.id, orderNumber: number, items: order.items, sign: -1, byName: o.staffName ?? "" });
  }
  return order;
}

export type PayInput = {
  shopId: string;
  orderIds: string[];
  method: PaymentMethod;
  /** ส่วนลดรวม (บาท) — กระจายลงทีละออเดอร์ */
  discount: number;
  /** เงินสดที่รับมา (เฉพาะ method = cash) */
  cashReceived?: number | null;
  staffName: string;
};

/** รับเงิน 1 ออเดอร์ หรือหลายออเดอร์รวมกัน (ทั้งโต๊ะ) */
export async function payOrders(tx: Tx, p: PayInput) {
  const ids = [...new Set(p.orderIds)];
  if (ids.length === 0 || ids.length > 50) throw new OrderError("เลือกบิลที่จะรับเงิน");
  await lockOrders(tx, p.shopId, ids);
  const orders = await tx.order.findMany({ where: { id: { in: ids }, shopId: p.shopId }, orderBy: { number: "asc" } });
  if (orders.length !== ids.length) throw new OrderError("ไม่พบบิล", 404);
  for (const o of orders) {
    if (o.status !== "open") throw new OrderError(`บิล #${o.number} ${o.status === "paid" ? "รับเงินไปแล้ว" : "ถูกยกเลิกแล้ว"}`, 409);
    if (o.kitchenStatus === "pending") throw new OrderError(`บิล #${o.number} ยังไม่ได้กดรับออเดอร์`, 409);
  }

  const subtotal = round2(orders.reduce((s, o) => s + o.subtotal, 0));
  const discount = round2(p.discount);
  if (discount < 0 || discount > subtotal) throw new OrderError("ส่วนลดเกินยอดบิล");
  const total = round2(subtotal - discount);

  let cashReceived: number | null = null;
  let change: number | null = null;
  if (p.method === "cash") {
    cashReceived = round2(p.cashReceived ?? total);
    if (!Number.isFinite(cashReceived) || cashReceived > 100_000_000) throw new OrderError("จำนวนเงินที่รับมาไม่ถูกต้อง");
    if (cashReceived < total) throw new OrderError("เงินที่รับมาน้อยกว่ายอดบิล");
    change = round2(cashReceived - total);
  }

  const now = new Date();
  const paidDate = bkkDate(now);
  const payRef = orders.length > 1 ? orders[0].id : null;
  let discountLeft = discount;
  for (let i = 0; i < orders.length; i++) {
    const o = orders[i];
    const d = round2(Math.min(discountLeft, o.subtotal));
    discountLeft = round2(discountLeft - d);
    await tx.order.update({
      where: { id: o.id },
      data: {
        status: "paid",
        discount: d,
        total: round2(o.subtotal - d),
        paymentMethod: p.method,
        // จ่ายรวม: เงินรับ/เงินทอนเก็บที่บิลแรก (บิลที่เป็น payRef) ที่เดียว
        cashReceived: i === 0 ? cashReceived : null,
        changeAmount: i === 0 ? change : null,
        paidAt: now,
        paidDate,
        payRef,
        // บิลที่จ่ายตอนสร้างจากหน้าขายยังไม่มีชื่อคนขาย → ใส่คนรับเงิน
        staffName: o.staffName || p.staffName,
      },
    });
  }
  return { total, change, cashReceived, payRef, firstOrderId: orders[0].id, numbers: orders.map((o) => o.number) };
}

/** ยกเลิกบิล (ทั้งที่ยังไม่จ่ายและจ่ายแล้ว) + คืนสต็อก */
export async function voidOrder(tx: Tx, v: { shopId: string; orderId: string; reason: string; byName: string }) {
  await lockOrders(tx, v.shopId, [v.orderId]);
  const order = await tx.order.findFirst({ where: { id: v.orderId, shopId: v.shopId }, include: { items: true } });
  if (!order) throw new OrderError("ไม่พบบิล", 404);
  if (order.status === "void") throw new OrderError("บิลนี้ถูกยกเลิกไปแล้ว", 409);
  await tx.order.update({
    where: { id: order.id },
    data: {
      status: "void",
      kitchenStatus: "none",
      voidReason: v.reason.trim().slice(0, 200) || "-",
      voidedAt: new Date(),
      voidedBy: v.byName,
      stockDeducted: false,
    },
  });
  if (order.stockDeducted) {
    await applyStock(tx, { shopId: v.shopId, orderId: order.id, orderNumber: order.number, items: order.items, sign: 1, byName: v.byName });
  }
  return order;
}

export const KITCHEN_ACTIONS = ["accept", "reject", "start", "ready", "done"] as const;
export type KitchenAction = (typeof KITCHEN_ACTIONS)[number];

// สถานะที่กดได้จากแต่ละสถานะ (ข้ามขั้นไปข้างหน้าได้ เช่น new → ready)
const KITCHEN_FLOW: Record<KitchenAction, { from: string[]; to: string }> = {
  accept: { from: ["pending"], to: "new" },
  reject: { from: ["pending"], to: "none" },
  start: { from: ["new"], to: "preparing" },
  ready: { from: ["new", "preparing"], to: "ready" },
  done: { from: ["new", "preparing", "ready"], to: "done" },
};

/** เปลี่ยนสถานะครัว · accept = รับออเดอร์ QR (ตัดสต็อกตอนนี้) · reject = ปฏิเสธออเดอร์ QR (ยกเลิกบิล) */
export async function kitchenAction(tx: Tx, k: { shop: { id: string; useKitchen: boolean }; orderId: string; action: KitchenAction; byName: string }) {
  await lockOrders(tx, k.shop.id, [k.orderId]);
  const order = await tx.order.findFirst({ where: { id: k.orderId, shopId: k.shop.id }, include: { items: true } });
  if (!order) throw new OrderError("ไม่พบออเดอร์", 404);
  if (order.status === "void") throw new OrderError("ออเดอร์นี้ถูกยกเลิกแล้ว", 409);
  const flow = KITCHEN_FLOW[k.action];
  if (!flow.from.includes(order.kitchenStatus)) throw new OrderError("ออเดอร์นี้ถูกเปลี่ยนสถานะไปแล้ว", 409);

  if (k.action === "reject") {
    await tx.order.update({
      where: { id: order.id },
      data: { status: "void", kitchenStatus: "none", voidReason: "ปฏิเสธออเดอร์จาก QR", voidedAt: new Date(), voidedBy: k.byName },
    });
    return;
  }
  if (k.action === "accept") {
    // ลูกค้าเลือกจ่ายก่อน → ต้องรับเงินพร้อมรับออเดอร์ (acceptAndPay) ไม่งั้นของเข้าครัวโดยยังไม่ได้เงิน
    if (order.payIntent && order.status !== "paid") throw new OrderError(`ออเดอร์ ${"#" + String(order.number).padStart(4, "0")} ลูกค้าเลือกจ่ายก่อน — กด "รับเงินและส่งครัว" ที่หน้าบิล`, 409);
    await markAccepted(tx, k.shop, order, k.byName);
    return;
  }
  await tx.order.update({ where: { id: order.id }, data: { kitchenStatus: flow.to } });
}

/** รับออเดอร์ QR: เข้าครัว + ตัดสต็อก (ร้านที่ไม่ใช้จอครัว: รับแล้วถือว่าจบขั้นครัว) */
async function markAccepted(
  tx: Tx,
  shop: { id: string; useKitchen: boolean },
  order: { id: string; number: number; staffName: string; items: { productId: string | null; qty: number }[] },
  byName: string,
): Promise<void> {
  await tx.order.update({
    where: { id: order.id },
    data: { kitchenStatus: shop.useKitchen ? "new" : "none", stockDeducted: true, staffName: order.staffName || byName },
  });
  await applyStock(tx, { shopId: shop.id, orderId: order.id, orderNumber: order.number, items: order.items, sign: -1, byName });
}

/** ออเดอร์ QR ที่รอรับ: รับเงินและส่งครัวในขั้นเดียว (ใช้กับออเดอร์จ่ายก่อน · ใช้กับออเดอร์ทั่วไปที่ลูกค้าจ่ายทันทีก็ได้) */
export async function acceptAndPay(tx: Tx, a: { shop: { id: string; useKitchen: boolean }; orderId: string; method: PaymentMethod; discount: number; cashReceived?: number | null; staffName: string }) {
  await lockOrders(tx, a.shop.id, [a.orderId]);
  const order = await tx.order.findFirst({ where: { id: a.orderId, shopId: a.shop.id }, include: { items: true } });
  if (!order) throw new OrderError("ไม่พบออเดอร์", 404);
  if (order.status === "void") throw new OrderError("ออเดอร์นี้ถูกยกเลิกแล้ว", 409);
  if (order.status === "paid") throw new OrderError("ออเดอร์นี้รับเงินไปแล้ว", 409);
  if (order.kitchenStatus !== "pending") throw new OrderError("ออเดอร์นี้ถูกรับไปแล้ว", 409);
  await markAccepted(tx, a.shop, order, a.staffName);
  return payOrders(tx, { shopId: a.shop.id, orderIds: [order.id], method: a.method, discount: a.discount, cashReceived: a.cashReceived, staffName: a.staffName });
}
