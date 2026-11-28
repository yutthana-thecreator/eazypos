// สิทธิ์ตามบทบาท — ไฟล์นี้ใช้ได้ทั้ง server และ client (ห้าม import ของฝั่ง server)
export type Role = "owner" | "manager" | "cashier" | "kitchen";

/** สิทธิ์ต่อกลุ่มงาน — ใช้ทั้งซ่อนเมนู (AppShell) และกันที่หน้า/API (lib/context.ts) */
export const CAN = {
  sell: ["owner", "manager", "cashier"], // ขาย รับเงิน เปิดบิล
  kitchen: ["owner", "manager", "cashier", "kitchen"], // จอครัว รับออเดอร์ QR
  voidOrder: ["owner", "manager"], // ยกเลิกบิล
  manage: ["owner", "manager"], // สินค้า สต็อก บัญชี รายงาน โต๊ะ
  admin: ["owner"], // พนักงาน ตั้งค่าร้าน สาขา แพ็กเกจ
} as const satisfies Record<string, readonly Role[]>;

export type Capability = keyof typeof CAN;

export function can(role: Role, cap: Capability): boolean {
  return (CAN[cap] as readonly Role[]).includes(role);
}

/** หน้าแรกของแต่ละบทบาท */
export function homeFor(role: Role): string {
  return role === "kitchen" ? "/kitchen" : "/pos";
}

export const STAFF_ROLES = ["manager", "cashier", "kitchen"] as const;
