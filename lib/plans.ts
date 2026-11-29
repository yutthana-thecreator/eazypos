// ============================================================================
//  แพ็กเกจ + ลิมิต — นิยามที่นี่ที่เดียว แล้วบังคับใช้ในโค้ด (lib/http.ts · lib/billing.ts)
//  !! ราคา (priceTHB) และลิมิตด้านล่างเป็น "ค่าตั้งต้น" ที่เจ้าของโปรเจกต์ยังไม่ได้ยืนยัน — แก้ที่ไฟล์นี้ที่เดียว
// ============================================================================
export type PlanId = "free" | "small" | "medium";

export type Plan = {
  id: PlanId;
  name: { th: string; en: string };
  priceTHB: number; // ต่อเดือน
  maxShops: number; // จำนวนร้าน/สาขา
  maxStaff: number; // พนักงาน (PIN) ต่อร้าน
  maxTables: number; // โต๊ะ/จุดสั่ง QR ต่อร้าน
  maxProducts: number; // สินค้า/เมนูต่อร้าน
  maxOrdersPerMonth: number; // บิลต่อร้านต่อเดือน (ไม่นับบิลที่ยกเลิก)
};

/** ค่าแทน "ไม่จำกัด" (ไม่ใช้ Infinity เพราะส่งเป็น JSON ไปหน้าจอไม่ได้) */
export const UNLIMITED = 1_000_000;

export const PLANS: Record<PlanId, Plan> = {
  // แพ็กฟรี = ใช้หลังหมดทดลอง/หมดอายุ (ไม่ต้องจ่าย ใช้ต่อได้แบบจำกัด) · ซื้อไม่ได้ ไม่อยู่ใน PLAN_IDS
  free: {
    id: "free",
    name: { th: "ฟรี", en: "Free" },
    priceTHB: 0,
    maxShops: 1,
    maxStaff: 1,
    maxTables: 5,
    maxProducts: 30,
    maxOrdersPerMonth: 300,
  },
  small: {
    id: "small",
    name: { th: "ร้านเล็ก", en: "Small" },
    priceTHB: 199,
    maxShops: 1,
    maxStaff: 3,
    maxTables: 10,
    maxProducts: UNLIMITED,
    maxOrdersPerMonth: UNLIMITED,
  },
  medium: {
    id: "medium",
    name: { th: "ร้านกลาง", en: "Medium" },
    priceTHB: 399,
    maxShops: 3,
    maxStaff: 15,
    maxTables: 50,
    maxProducts: UNLIMITED,
    maxOrdersPerMonth: UNLIMITED,
  },
};

/** แพ็กที่ซื้อได้ (ไม่รวมแพ็กฟรี) */
export const PLAN_IDS: PlanId[] = ["small", "medium"];

/** ทดลองใช้ฟรีกี่วันหลังสมัคร */
export const TRIAL_DAYS = 14;

export function getPlan(planId: string | null | undefined): Plan {
  return PLANS[(planId as PlanId) ?? "small"] ?? PLANS.small;
}

/** แพ็กที่ใช้จริงตอนนี้: หมดทดลอง/เลยผ่อนผัน/ค้างจ่าย → แพ็กฟรี (ใช้ต่อได้แบบจำกัด ไม่ล็อกร้าน) */
export function effectivePlan(org: SubOrg & { plan: string }): Plan {
  return subscriptionState(org) === "free" ? PLANS.free : getPlan(org.plan);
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
 *   free     — trial หมด / เลยช่วงผ่อนผัน / past_due / canceled → ใช้ต่อได้ด้วยลิมิตแพ็กฟรี (effectivePlan)
 */
export type SubState = "trialing" | "active" | "grace" | "free";

export function subscriptionState(org: SubOrg, now: Date = new Date()): SubState {
  if (org.planStatus === "trialing") {
    return !org.trialEndsAt || org.trialEndsAt > now ? "trialing" : "free";
  }
  if (org.planStatus === "active") {
    // planStatus ไม่ถูกเปลี่ยนเองตอนหมดอายุ (จ่ายทีละรอบ) → ต้องดูวันหมดเอง
    if (!org.currentPeriodEnd || org.currentPeriodEnd > now) return "active";
    return org.currentPeriodEnd.getTime() + GRACE_DAYS * DAY_MS > now.getTime() ? "grace" : "free";
  }
  return "free"; // past_due | canceled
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

/** true ถ้าใช้แพ็กที่จ่ายเงิน/ทดลองอยู่ (false = ตกเป็นแพ็กฟรี) — ไม่ใช้กันการเข้าระบบแล้ว แพ็กฟรีใช้ต่อได้ */
export function isActiveSubscription(org: SubOrg): boolean {
  return subscriptionState(org) !== "free";
}
