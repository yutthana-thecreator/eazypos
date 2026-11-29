// ประเภทร้าน — กำหนดค่าเริ่มต้นของการทำงาน (ใช้ได้ทั้ง server และ client)
//   restaurant: โต๊ะ + QR สั่งที่โต๊ะ + จอครัว + ส่งครัวจ่ายทีหลัง
//   cafe:       จ่ายก่อน + เลขคิวรายวัน + จอบาร์ (จอครัว) + จอเรียกคิว
//   retail:     ยิงบาร์โค้ด ไม่มีครัว/โต๊ะ/คิว
export const SHOP_TYPES = ["restaurant", "cafe", "retail"] as const;
export type ShopType = (typeof SHOP_TYPES)[number];

export function asShopType(v: unknown): ShopType {
  return (SHOP_TYPES as readonly string[]).includes(String(v)) ? (v as ShopType) : "restaurant";
}

/** ค่าตั้งต้นตอนสร้างร้าน (เปลี่ยนภายหลังได้ที่ตั้งค่าร้าน) */
export function shopDefaults(t: ShopType): { useKitchen: boolean; qrOrdering: boolean; useQueue: boolean } {
  if (t === "cafe") return { useKitchen: true, qrOrdering: false, useQueue: true };
  if (t === "retail") return { useKitchen: false, qrOrdering: false, useQueue: false };
  return { useKitchen: true, qrOrdering: true, useQueue: false };
}

export const SHOP_TYPE_LABEL: Record<ShopType, { th: string; en: string }> = {
  restaurant: { th: "ร้านอาหาร", en: "Restaurant" },
  cafe: { th: "คาเฟ่ / ร้านเครื่องดื่ม", en: "Café / drinks" },
  retail: { th: "ร้านค้าปลีก", en: "Retail shop" },
};
