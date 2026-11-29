// ตัวเลือกเสริมของเมนู — ตรวจสิ่งที่เลือก + คำนวณราคาเพิ่ม ฝั่งเซิร์ฟเวอร์เท่านั้น (ไม่เชื่อราคาจากหน้าจอ)
import { Prisma } from "@prisma/client";
import { round2 } from "./money";
import { OrderError } from "./orders-error";

type Tx = Prisma.TransactionClient;

export type GroupWithOptions = {
  id: string;
  name: string;
  required: boolean;
  maxSelect: number;
  options: { id: string; name: string; price: number }[];
};

/** กลุ่มตัวเลือกของแต่ละสินค้า (เฉพาะของร้านนี้) */
export async function loadProductGroups(tx: Tx, shopId: string, productIds: string[]): Promise<Map<string, GroupWithOptions[]>> {
  const out = new Map<string, GroupWithOptions[]>();
  if (productIds.length === 0) return out;
  const links = await tx.productOptionGroup.findMany({
    where: { productId: { in: productIds }, group: { shopId } },
    orderBy: [{ sortOrder: "asc" }],
    include: { group: { include: { options: { orderBy: { sortOrder: "asc" } } } } },
  });
  for (const l of links) {
    const g = l.group;
    const list = out.get(l.productId) ?? [];
    list.push({ id: g.id, name: g.name, required: g.required, maxSelect: g.maxSelect, options: g.options.map((o) => ({ id: o.id, name: o.name, price: o.price })) });
    out.set(l.productId, list);
  }
  return out;
}

/** แปลงตัวเลือกที่ส่งมา → ราคาเพิ่ม + ข้อความ · ผิดกติกา (ไม่ใช่ของเมนูนี้ / เกินจำนวน / ไม่เลือกกลุ่มที่บังคับ) = error */
export function applyOptions(productName: string, groups: GroupWithOptions[], optionIds: string[]): { extra: number; text: string } {
  const chosen = new Set(optionIds);
  const parts: string[] = [];
  let extra = 0;
  let matched = 0;
  for (const g of groups) {
    const picked = g.options.filter((o) => chosen.has(o.id));
    matched += picked.length;
    if (g.required && picked.length === 0) throw new OrderError(`"${productName}" ต้องเลือก${g.name}`);
    if (picked.length > Math.max(1, g.maxSelect)) throw new OrderError(`"${productName}" เลือก${g.name}ได้ไม่เกิน ${g.maxSelect} อย่าง`);
    for (const o of picked) {
      extra += o.price;
      parts.push(o.price > 0 ? `${o.name} +${o.price}` : o.name);
    }
  }
  if (matched !== chosen.size) throw new OrderError(`ตัวเลือกของ "${productName}" ไม่ถูกต้อง กรุณาเลือกใหม่`, 409);
  return { extra: round2(extra), text: parts.join(", ") };
}

/** ตั้งกลุ่มตัวเลือกของเมนูใหม่ทั้งชุด — กลุ่มต้องเป็นของร้านเดียวกัน (ไม่งั้น error) */
export async function setProductGroups(tx: Tx, shopId: string, productId: string, raw: unknown): Promise<void> {
  if (!Array.isArray(raw)) return;
  const ids = [...new Set(raw.filter((x): x is string => typeof x === "string"))].slice(0, 20);
  if (ids.length) {
    const n = await tx.optionGroup.count({ where: { id: { in: ids }, shopId } });
    if (n !== ids.length) throw new OrderError("ไม่พบกลุ่มตัวเลือกบางกลุ่ม", 404);
  }
  await tx.productOptionGroup.deleteMany({ where: { productId } });
  if (ids.length) await tx.productOptionGroup.createMany({ data: ids.map((groupId, i) => ({ productId, groupId, sortOrder: i })) });
}

export type GroupInput = { name: string; nameEn: string; required: boolean; maxSelect: number; options: { name: string; nameEn: string; price: number }[] };

/** อ่าน/ตรวจข้อมูลกลุ่มตัวเลือกจาก body ของ API */
export function parseGroupInput(b: Record<string, unknown>): GroupInput {
  const s = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);
  const name = s(b.name, 40);
  if (!name) throw new OrderError("กรอกชื่อกลุ่มตัวเลือก เช่น ความหวาน");
  const raw = Array.isArray(b.options) ? b.options : [];
  const options = raw.slice(0, 30).map((r) => {
    const o = (r ?? {}) as Record<string, unknown>;
    const price = round2(Number(o.price ?? 0));
    if (!Number.isFinite(price) || price < 0 || price > 100_000) throw new OrderError("ราคาตัวเลือกไม่ถูกต้อง");
    return { name: s(o.name, 40), nameEn: s(o.nameEn, 40), price };
  }).filter((o) => o.name);
  if (options.length === 0) throw new OrderError("ใส่ตัวเลือกอย่างน้อย 1 อย่าง");
  const maxSelect = Math.trunc(Number(b.maxSelect ?? 1));
  if (!Number.isFinite(maxSelect) || maxSelect < 1 || maxSelect > 30) throw new OrderError("จำนวนที่เลือกได้ไม่ถูกต้อง");
  return { name, nameEn: s(b.nameEn, 40), required: b.required === true, maxSelect: Math.min(maxSelect, options.length), options };
}
