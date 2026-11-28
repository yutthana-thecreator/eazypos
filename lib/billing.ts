// ตรวจคำขอเปลี่ยน/ต่อแพ็กเกจ — ใช้ร่วมกันทุกเส้นทางจ่ายเงิน
import { prisma } from "./db";
import { PLANS, type BillingCycle, type Plan, type PlanId } from "./plans";

export type PlanChoice = { ok: true; plan: PlanId; target: Plan; cycle: BillingCycle } | { ok: false; message: string; status: number };

export async function validatePlanChoice(orgId: string, body: { plan?: unknown; cycle?: unknown }): Promise<PlanChoice> {
  const plan = String(body.plan ?? "") as PlanId;
  const cycle: BillingCycle = body.cycle === "yearly" ? "yearly" : "monthly";
  const target = PLANS[plan];
  if (!target) return { ok: false, message: "แพ็กเกจไม่ถูกต้อง", status: 400 };

  // กันลดแพ็กแล้วเกินลิมิต: จำนวนร้าน · พนักงานต่อร้าน · โต๊ะต่อร้าน
  const shops = await prisma.shop.findMany({
    where: { orgId },
    select: { name: true, _count: { select: { staff: { where: { isActive: true } }, tables: true } } },
  });
  if (shops.length > target.maxShops) {
    return { ok: false, message: `เลือกแพ็ก${target.name.th}ไม่ได้: มี ${shops.length} ร้าน เกินลิมิต ${target.maxShops}`, status: 409 };
  }
  for (const s of shops) {
    if (s._count.staff > target.maxStaff) {
      return { ok: false, message: `เลือกแพ็ก${target.name.th}ไม่ได้: ร้าน ${s.name} มีพนักงาน ${s._count.staff} คน เกินลิมิต ${target.maxStaff}`, status: 409 };
    }
    if (s._count.tables > target.maxTables) {
      return { ok: false, message: `เลือกแพ็ก${target.name.th}ไม่ได้: ร้าน ${s.name} มี ${s._count.tables} โต๊ะ เกินลิมิต ${target.maxTables}`, status: 409 };
    }
  }
  return { ok: true, plan, target, cycle };
}
