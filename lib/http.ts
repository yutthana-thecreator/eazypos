// ตัวช่วยของ API route — แปลง error เป็นคำตอบ + ตรวจลิมิตแพ็กเกจ
import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "./db";
import { apiError } from "./context";
import { OrderError } from "./orders";
import { getPlan } from "./plans";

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

type Org = { id: string; plan: string };

/** ข้อความเมื่อชนลิมิตแพ็ก (null = ยังเพิ่มได้) */
export async function staffLimit(org: Org, shopId: string): Promise<string | null> {
  const plan = getPlan(org.plan);
  const n = await prisma.staff.count({ where: { shopId, isActive: true } });
  return n >= plan.maxStaff ? `แพ็ก${plan.name.th}เพิ่มพนักงานได้ ${plan.maxStaff} คนต่อร้าน — อัปเกรดแพ็กเพื่อเพิ่ม` : null;
}

export async function tableLimit(org: Org, shopId: string): Promise<string | null> {
  const plan = getPlan(org.plan);
  const n = await prisma.diningTable.count({ where: { shopId } });
  return n >= plan.maxTables ? `แพ็ก${plan.name.th}สร้างโต๊ะ/จุดสั่งได้ ${plan.maxTables} จุดต่อร้าน — อัปเกรดแพ็กเพื่อเพิ่ม` : null;
}

export async function shopLimit(org: Org): Promise<string | null> {
  const plan = getPlan(org.plan);
  const n = await prisma.shop.count({ where: { orgId: org.id } });
  return n >= plan.maxShops ? `แพ็ก${plan.name.th}มีได้ ${plan.maxShops} ร้าน/สาขา — อัปเกรดแพ็กเพื่อเพิ่ม` : null;
}
