// ตัวช่วยของ API route — แปลง error เป็นคำตอบ + ตรวจลิมิตแพ็กเกจ
import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "./db";
import { apiError } from "./context";
import { OrderError } from "./orders";
import { effectivePlan, UNLIMITED, type Plan } from "./plans";
import { bkkDate, monthStart } from "./dates";

export function ok(data: Record<string, unknown> = {}): NextResponse {
  return NextResponse.json({ ok: true, ...data });
}

/** catch ของทุก route: OrderError = ข้อความถึงผู้ใช้ · ข้อมูลซ้ำ (unique) = 409 · อื่น ๆ = 500 (ไม่เผยรายละเอียด) */
export function fail(e: unknown): NextResponse {
  if (e instanceof OrderError) return apiError(e.message, e.status);
  if (e instanceof Prisma.PrismaClientKnownRequestError) {
    if (e.code === "P2002") return apiError("ข้อมูลซ้ำกับที่มีอยู่แล้ว (เช่น บาร์โค้ดซ้ำ)", 409);
    if (e.code === "P2025") return apiError("ไม่พบรายการ", 404);
  }
  console.error("[api]", e);
  return apiError("เกิดข้อผิดพลาด กรุณาลองใหม่", 500);
}

type Org = { id: string; plan: string; planStatus: string; trialEndsAt: Date | null; currentPeriodEnd: Date | null };

const upgrade = (plan: Plan) => (plan.id === "free" ? "สมัครแพ็กรายเดือนเพื่อปลดลิมิต" : "อัปเกรดแพ็กเพื่อเพิ่ม");

/** ข้อความเมื่อชนลิมิตแพ็ก (null = ยังเพิ่มได้) — ใช้แพ็กที่ใช้จริง (หมดทดลอง = แพ็กฟรี) */
export async function staffLimit(org: Org, shopId: string): Promise<string | null> {
  const plan = effectivePlan(org);
  const n = await prisma.staff.count({ where: { shopId, isActive: true } });
  return n >= plan.maxStaff ? `แพ็ก${plan.name.th}เพิ่มพนักงานได้ ${plan.maxStaff} คนต่อร้าน — ${upgrade(plan)}` : null;
}

export async function tableLimit(org: Org, shopId: string, adding = 1): Promise<string | null> {
  const plan = effectivePlan(org);
  const n = await prisma.diningTable.count({ where: { shopId } });
  return n + adding > plan.maxTables ? `แพ็ก${plan.name.th}สร้างโต๊ะ/จุดสั่งได้ ${plan.maxTables} จุดต่อร้าน (มีแล้ว ${n}) — ${upgrade(plan)}` : null;
}

export async function shopLimit(org: Org): Promise<string | null> {
  const plan = effectivePlan(org);
  const n = await prisma.shop.count({ where: { orgId: org.id } });
  return n >= plan.maxShops ? `แพ็ก${plan.name.th}มีได้ ${plan.maxShops} ร้าน/สาขา — ${upgrade(plan)}` : null;
}

export async function productLimit(org: Org, shopId: string, adding = 1): Promise<string | null> {
  const plan = effectivePlan(org);
  if (plan.maxProducts >= UNLIMITED) return null;
  const n = await prisma.product.count({ where: { shopId } });
  return n + adding > plan.maxProducts ? `แพ็ก${plan.name.th}มีสินค้า/เมนูได้ ${plan.maxProducts} รายการต่อร้าน (มีแล้ว ${n}) — ${upgrade(plan)}` : null;
}

/** บิลเดือนนี้ของร้าน (ไม่นับที่ยกเลิก) */
export async function ordersThisMonth(shopId: string): Promise<number> {
  return prisma.order.count({ where: { shopId, status: { not: "void" }, businessDate: { gte: monthStart(bkkDate()) } } });
}

export async function orderQuota(org: Org, shopId: string): Promise<string | null> {
  const plan = effectivePlan(org);
  if (plan.maxOrdersPerMonth >= UNLIMITED) return null;
  const n = await ordersThisMonth(shopId);
  return n >= plan.maxOrdersPerMonth ? `แพ็ก${plan.name.th}เปิดบิลได้ ${plan.maxOrdersPerMonth} บิลต่อเดือน (ครบแล้ว) — ${upgrade(plan)}` : null;
}
