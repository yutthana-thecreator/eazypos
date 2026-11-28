// ============================================================================
//  จำกัดความถี่ — นับเหตุการณ์ในตาราง RateEvent ต่อ scope + key (IP หรือ id)
//  key ถูกแฮชก่อนเก็บ (ไม่เก็บ IP ตรง ๆ)
// ============================================================================
import { createHash } from "crypto";
import { headers } from "next/headers";
import { prisma } from "./db";

const MIN = 60 * 1000;

export const LIMITS = {
  login: { max: 10, windowMs: 15 * MIN }, // นับเฉพาะครั้งที่รหัสผิด ต่อ IP
  signup: { max: 5, windowMs: 60 * MIN }, // นับบัญชีที่สมัครสำเร็จ ต่อ IP
  forgot: { max: 5, windowMs: 60 * MIN }, // นับทุกคำขอ ต่อ IP
  pin: { max: 5, windowMs: 15 * MIN }, // PIN ผิด ต่อพนักงาน 1 คน
  support: { max: 5, windowMs: 60 * MIN }, // ฟอร์มขอความช่วยเหลือ ต่อบัญชีผู้ใช้
  qrOrder: { max: 12, windowMs: 10 * MIN }, // ลูกค้าสั่งผ่าน QR ต่อโต๊ะ (ไม่ใช้ IP — ลูกค้าทั้งร้านมักออกเน็ตจาก Wi-Fi เดียวกัน)
} as const;

export type RateScope = keyof typeof LIMITS;

export async function clientIp(): Promise<string> {
  const h = await headers();
  return (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "unknown";
}

function hashKey(scope: RateScope, key: string): string {
  return createHash("sha256").update(`${scope}:${key}`).digest("hex");
}

/** true = ครบโควตาในช่วงเวลาแล้ว (ให้ปฏิเสธคำขอ) · ไม่ส่ง key = ใช้ IP ของผู้เรียก */
export async function rateLimited(scope: RateScope, key?: string): Promise<boolean> {
  const { max, windowMs } = LIMITS[scope];
  const n = await prisma.rateEvent.count({
    where: { scope, keyHash: hashKey(scope, key ?? (await clientIp())), createdAt: { gte: new Date(Date.now() - windowMs) } },
  });
  return n >= max;
}

export async function recordRate(scope: RateScope, key?: string): Promise<void> {
  await prisma.rateEvent.create({ data: { scope, keyHash: hashKey(scope, key ?? (await clientIp())) } });
}

export async function clearRate(scope: RateScope, key: string): Promise<void> {
  await prisma.rateEvent.deleteMany({ where: { scope, keyHash: hashKey(scope, key) } });
}

export function rateLimitMessage(scope: RateScope, en: boolean): string {
  const mins = Math.round(LIMITS[scope].windowMs / MIN);
  return en ? `Too many attempts. Please wait ${mins} minutes and try again.` : `ลองหลายครั้งเกินไป กรุณารอ ${mins} นาทีแล้วลองใหม่`;
}
