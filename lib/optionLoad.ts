// โหลดกลุ่มตัวเลือกของร้าน + เมนูไหนใช้กลุ่มไหน (สำหรับหน้าขายและเมนู QR)
import { prisma } from "./db";
import type { OptGroup } from "./optionTypes";

export async function loadShopOptions(shopId: string): Promise<{ groups: OptGroup[]; byProduct: Map<string, string[]> }> {
  const [groups, links] = await Promise.all([
    prisma.optionGroup.findMany({
      where: { shopId },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: { id: true, name: true, nameEn: true, required: true, maxSelect: true, options: { orderBy: { sortOrder: "asc" }, select: { id: true, name: true, nameEn: true, price: true } } },
    }),
    prisma.productOptionGroup.findMany({ where: { group: { shopId } }, orderBy: { sortOrder: "asc" }, select: { productId: true, groupId: true } }),
  ]);
  const byProduct = new Map<string, string[]>();
  for (const l of links) byProduct.set(l.productId, [...(byProduct.get(l.productId) ?? []), l.groupId]);
  return { groups, byProduct };
}
