import { prisma } from "@/lib/db";
import { apiError, readJson, requireApi } from "@/lib/context";
import { fail, ok } from "@/lib/http";
import { parseMoney, round2 } from "@/lib/money";
import { effectivePlan, UNLIMITED } from "@/lib/plans";
import { moveStock } from "@/lib/stock";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_ROWS = 1000;

// นำเข้าสินค้าจากไฟล์ (หน้าจออ่านไฟล์ Excel/CSV แล้วส่งเป็นแถวมา)
// จับคู่สินค้าเดิม: บาร์โค้ดตรงกัน → ไม่งั้นชื่อตรงกัน → อัปเดต · ไม่ตรง = สร้างใหม่ (ตามลิมิตแพ็ก)
// สต็อก: ใส่ค่า = ตั้งยอดคงเหลือเป็นค่านั้น (บันทึกประวัติ "นำเข้าจากไฟล์")
export async function POST(req: Request) {
  const g = await requireApi("manage");
  if (g.error) return g.error;
  const { shop, org, actorName } = g.ctx;
  try {
    const b = await readJson(req);
    const rows = Array.isArray(b.rows) ? b.rows : [];
    if (rows.length === 0) return apiError("ไม่มีรายการให้นำเข้า");
    if (rows.length > MAX_ROWS) return apiError(`นำเข้าได้ครั้งละไม่เกิน ${MAX_ROWS} รายการ`);

    const [products, categories, lastSort] = await Promise.all([
      prisma.product.findMany({ where: { shopId: shop.id }, select: { id: true, name: true, barcode: true, stockLinks: { select: { stockItemId: true }, take: 1 } } }),
      prisma.category.findMany({ where: { shopId: shop.id }, select: { id: true, name: true } }),
      prisma.product.aggregate({ where: { shopId: shop.id }, _max: { sortOrder: true } }),
    ]);
    const byBarcode = new Map(products.filter((p) => p.barcode).map((p) => [p.barcode!, p]));
    const byName = new Map(products.map((p) => [p.name.trim().toLowerCase(), p]));
    const catByName = new Map(categories.map((c) => [c.name.trim().toLowerCase(), c.id]));
    const plan = effectivePlan(org);
    let productCount = products.length;
    let sort = lastSort._max.sortOrder ?? 0;
    let created = 0, updated = 0;
    const errors: { row: number; message: string }[] = [];
    const s = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);

    for (let i = 0; i < rows.length; i++) {
      const rowNo = i + 2; // แถวที่ 1 ในไฟล์คือหัวตาราง
      const r = (rows[i] ?? {}) as Record<string, unknown>;
      try {
        const name = s(r.name, 80);
        if (!name) throw new Error("ไม่มีชื่อสินค้า");
        const price = parseMoney(s(r.price, 20), 1_000_000);
        if (price === null) throw new Error("ราคาไม่ถูกต้อง");
        const costText = s(r.cost, 20);
        const cost = costText ? parseMoney(costText, 1_000_000) : 0;
        if (cost === null) throw new Error("ต้นทุนไม่ถูกต้อง");
        const barcode = s(r.barcode, 60) || null;
        const stockText = s(r.stock, 20).replace(/,/g, "");
        const stock = stockText === "" ? null : round2(Number(stockText));
        if (stock !== null && (!Number.isFinite(stock) || stock < 0 || stock > 1_000_000)) throw new Error("สต็อกไม่ถูกต้อง");

        let categoryId: string | null = null;
        const catName = s(r.category, 60);
        if (catName) {
          categoryId = catByName.get(catName.toLowerCase()) ?? null;
          if (!categoryId) {
            const c = await prisma.category.create({ data: { shopId: shop.id, name: catName, sortOrder: (catByName.size + 1) * 10 } });
            catByName.set(catName.toLowerCase(), c.id);
            categoryId = c.id;
          }
        }

        const existing = (barcode && byBarcode.get(barcode)) || byName.get(name.toLowerCase());
        if (existing) {
          await prisma.product.update({
            where: { id: existing.id },
            data: { name, price, cost, ...(categoryId ? { categoryId } : {}), ...(s(r.nameEn, 80) ? { nameEn: s(r.nameEn, 80) } : {}), ...(barcode ? { barcode } : {}) },
          });
          if (stock !== null) {
            const linked = existing.stockLinks[0]?.stockItemId;
            if (linked) {
              await prisma.$transaction((tx) => moveStock(tx, { shopId: shop.id, stockItemId: linked, type: "adjust", qty: stock, note: "นำเข้าจากไฟล์", byName: actorName }));
            } else {
              const si = await prisma.stockItem.create({ data: { shopId: shop.id, name, qty: stock } });
              await prisma.productStock.create({ data: { productId: existing.id, stockItemId: si.id, qtyPerSale: 1 } });
              await prisma.stockLog.create({ data: { shopId: shop.id, stockItemId: si.id, type: "adjust", delta: stock, balanceAfter: stock, note: "นำเข้าจากไฟล์", byName: actorName } });
              existing.stockLinks = [{ stockItemId: si.id }];
            }
          }
          updated++;
        } else {
          if (plan.maxProducts < UNLIMITED && productCount >= plan.maxProducts) {
            throw new Error(`แพ็ก${plan.name.th}มีสินค้าได้ ${plan.maxProducts} รายการ`);
          }
          sort += 10;
          const p = await prisma.product.create({ data: { shopId: shop.id, categoryId, name, nameEn: s(r.nameEn, 80), price, cost, barcode, sortOrder: sort } });
          const entry = { id: p.id, name, barcode, stockLinks: [] as { stockItemId: string }[] };
          if (stock !== null) {
            const si = await prisma.stockItem.create({ data: { shopId: shop.id, name, qty: stock } });
            await prisma.productStock.create({ data: { productId: p.id, stockItemId: si.id, qtyPerSale: 1 } });
            if (stock > 0) await prisma.stockLog.create({ data: { shopId: shop.id, stockItemId: si.id, type: "receive", delta: stock, balanceAfter: stock, note: "นำเข้าจากไฟล์", byName: actorName } });
            entry.stockLinks = [{ stockItemId: si.id }];
          }
          byName.set(name.toLowerCase(), entry);
          if (barcode) byBarcode.set(barcode, entry);
          productCount++;
          created++;
        }
      } catch (e) {
        // ข้อความของเราเอง (Error/OrderError) แสดงได้ · ข้อผิดพลาดของฐานข้อมูลไม่แสดงรายละเอียด
        const code = (e as { code?: string }).code;
        if (code && code !== "P2002") console.error("[import]", e);
        errors.push({ row: rowNo, message: code === "P2002" ? "บาร์โค้ดซ้ำกับสินค้าอื่น" : code ? "บันทึกไม่ได้" : (e as Error).message || "บันทึกไม่ได้" });
      }
    }
    return ok({ created, updated, errors });
  } catch (e) {
    return fail(e);
  }
}
