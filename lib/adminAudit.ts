// บันทึกว่าแอดมินระบบทำอะไรในร้านลูกค้า (ดูได้ที่หน้า /admin)
import { prisma } from "./db";

export async function logAdmin(entry: {
  adminEmail: string;
  orgId: string;
  orgName: string;
  action: "impersonate_start" | "impersonate_end" | "api";
  method?: string;
  path?: string;
}): Promise<void> {
  // log ล้มต้องไม่ทำให้งานหลักล้ม
  await prisma.adminAuditLog.create({ data: entry }).catch((e) => console.error("[adminAudit]", e));
}
