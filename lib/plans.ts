// ============================================================================
//  แพ็กเกจ + ลิมิต — นิยามที่นี่ที่เดียว แล้วบังคับใช้ในโค้ด (lib/limits.ts)
//  !! ราคา (priceTHB) และลิมิตด้านล่างเป็น "ค่าตั้งต้น" ที่เจ้าของโปรเจกต์ยังไม่ได้ยืนยัน — แก้ที่ไฟล์นี้ที่เดียว
// ============================================================================
export type PlanId = "small" | "medium";

export type Plan = {
  id: PlanId;
  name: { th: string; en: string };
  priceTHB: number; // ต่อเดือน
  maxShops: number; // จำนวนร้าน/สาขา
  maxStaff: number; // พนักงาน (PIN) ต่อร้าน
  maxTables: number; // โต๊ะ/จุดสั่ง QR ต่อร้าน
};

export const PLANS: Record<PlanId, Plan> = {
  small: {
    id: "small",
    name: { th: "ร้านเล็ก", en: "Small" },
    priceTHB: 199,
    maxShops: 1,
    maxStaff: 3,
    maxTables: 10,
  },
  medium: {
    id: "medium",
    name: { th: "ร้านกลาง", en: "Medium" },
    priceTHB: 399,
    maxShops: 3,
    maxStaff: 15,
    maxTables: 50,
  },
};

export const PLAN_IDS = Object.keys(PLANS) as PlanId[];

/** ทดลองใช้ฟรีกี่วันหลังสมัคร */
export const TRIAL_DAYS = 14;

export function getPlan(planId: string | null | undefined): Plan {
  return PLANS[(planId as PlanId) ?? "small"] ?? PLANS.small;
}

export type BillingCycle = "monthly" | "yearly";

// รายปี = ราคาเดือน × 10 (จ่าย 10 เดือน ใช้ได้ 12)
export const YEARLY_MONTHS_CHARGED = 10;

export function planPrice(plan: Plan, cycle: BillingCycle): number {
  return cycle === "yearly" ? plan.priceTHB * YEARLY_MONTHS_CHARGED : plan.priceTHB;
}

/** วันหมดอายุถัดไป: ต่อจากวันหมดเดิม (ถ้ายังไม่หมด) หรือจากวันนี้ */
export function nextPeriodEnd(from: Date, cycle: BillingCycle): Date {
  const base = from > new Date() ? new Date(from) : new Date();
  if (cycle === "yearly") base.setFullYear(base.getFullYear() + 1);
  else base.setMonth(base.getMonth() + 1);
  return base;
}

/** ผ่อนผันหลังแพ็กหมดอายุ (วัน) — ยังใช้ได้ระหว่างรอชำระ แต่หน้าจอเตือนแล้ว */
export const GRACE_DAYS = 3;

const DAY_MS = 24 * 3600 * 1000;

type SubOrg = { planStatus: string; trialEndsAt: Date | null; currentPeriodEnd: Date | null };

/**
 * สถานะการใช้งานจริง (ไม่ใช่แค่ planStatus ใน DB)
 *   trialing — ทดลองใช้ ยังไม่หมด
 *   active   — จ่ายแล้ว ยังไม่ถึง currentPeriodEnd (หรือไม่มีวันหมด = แอดมินเปิดให้แบบไม่กำหนดวัน)
 *   grace    — เลย currentPeriodEnd แล้ว แต่ยังอยู่ในช่วงผ่อนผัน GRACE_DAYS วัน
 *   expired  — trial หมด / เลยช่วงผ่อนผัน / past_due / canceled
 */
export function subscriptionState(org: SubOrg, now: Date = new Date()): "trialing" | "active" | "grace" | "expired" {
  if (org.planStatus === "trialing") {
    return !org.trialEndsAt || org.trialEndsAt > now ? "trialing" : "expired";
  }
  if (org.planStatus === "active") {
    // planStatus ไม่ถูกเปลี่ยนเองตอนหมดอายุ (จ่ายทีละรอบ) → ต้องดูวันหมดเอง
    if (!org.currentPeriodEnd || org.currentPeriodEnd > now) return "active";
    return org.currentPeriodEnd.getTime() + GRACE_DAYS * DAY_MS > now.getTime() ? "grace" : "expired";
  }
  return "expired"; // past_due | canceled
}

/** วันที่เหลือก่อนใช้งานไม่ได้ (ปัดขึ้น) — trial: ถึง trialEndsAt · grace: ถึงสิ้นช่วงผ่อนผัน · active: ถึง currentPeriodEnd */
export function daysLeft(org: SubOrg, now: Date = new Date()): number | null {
  const st = subscriptionState(org, now);
  let end: number | null = null;
  if (st === "trialing") end = org.trialEndsAt?.getTime() ?? null;
  else if (st === "active") end = org.currentPeriodEnd?.getTime() ?? null;
  else if (st === "grace") end = (org.currentPeriodEnd?.getTime() ?? 0) + GRACE_DAYS * DAY_MS;
  if (end === null) return null;
  return Math.max(0, Math.ceil((end - now.getTime()) / DAY_MS));
}

/** true ถ้าเข้าถึงระบบได้ (trial ยังไม่หมด / จ่ายแล้วยังไม่หมดอายุ / อยู่ในช่วงผ่อนผัน) */
export function isActiveSubscription(org: SubOrg): boolean {
  return subscriptionState(org) !== "expired";
}
