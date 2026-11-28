// ============================================================================
//  ลิงก์ตั้งรหัสผ่านใหม่ — โทเคนแบบเซ็นด้วย HMAC ไม่ต้องเก็บในฐานข้อมูล (ไม่ต้องแก้สคีมา)
//  รูปแบบ: <userId>.<หมดอายุ ms>.<ลายเซ็น>
//  ลายเซ็นผูกกับ passwordHash ปัจจุบัน → ตั้งรหัสใหม่แล้ว ลิงก์เดิม (และลิงก์อื่นที่ขอไว้) ใช้ไม่ได้ทันที
// ============================================================================
import { createHmac, timingSafeEqual } from "crypto";
import { prisma } from "./db";

export const RESET_TTL_MS = 60 * 60 * 1000; // 1 ชั่วโมง

function secret(): string {
  const s = process.env.AUTH_SECRET;
  if (!s) throw new Error("ยังไม่ได้ตั้ง AUTH_SECRET");
  return s;
}

function sign(userId: string, exp: number, passwordHash: string): string {
  return createHmac("sha256", secret()).update(`pwreset:${userId}:${exp}:${passwordHash}`).digest("base64url");
}

export function makeResetToken(user: { id: string; passwordHash: string }, now = Date.now()): string {
  const exp = now + RESET_TTL_MS;
  return `${user.id}.${exp}.${sign(user.id, exp, user.passwordHash)}`;
}

/** คืนผู้ใช้ถ้าโทเคนถูกต้อง ยังไม่หมดอายุ และรหัสผ่านยังไม่ถูกเปลี่ยนหลังออกลิงก์ */
export async function verifyResetToken(token: string) {
  const parts = String(token ?? "").split(".");
  if (parts.length !== 3) return null;
  const [userId, expStr, sig] = parts;
  const exp = Number(expStr);
  if (!userId || !Number.isFinite(exp) || exp < Date.now()) return null;
  const user = await prisma.appUser.findUnique({ where: { id: userId } });
  if (!user || !user.isActive) return null;
  const want = Buffer.from(sign(user.id, exp, user.passwordHash));
  const got = Buffer.from(sig);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  return user;
}
