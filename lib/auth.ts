// ============================================================================
//  Auth — session-based (opaque token ใน DB + httpOnly cookie)
//  ใช้ node:crypto (scrypt) แฮชรหัสผ่าน/PIN — ไม่ต้องพึ่ง native dependency
// ============================================================================
import { cache } from "react";
import { cookies } from "next/headers";
import { randomBytes, scryptSync, timingSafeEqual, createHmac } from "crypto";
import { prisma } from "./db";

export const SESSION_COOKIE = "ep_session";
export const ADMIN_COOKIE = "ep_admin";
export const SHOP_COOKIE = "ep_shop";

// idle timeout แบบ sliding — หลุดเมื่อไม่มีกิจกรรมเกินช่วงนี้ (หรือปิดเบราว์เซอร์ เพราะ cookie เป็น session cookie)
const IDLE_MS = 12 * 60 * 60 * 1000; // 12 ชั่วโมง (เครื่องขายเปิดทั้งวัน)
// แอดมินระบบเข้าจัดการแทนร้าน — สั้น และไม่ต่ออายุอัตโนมัติ
export const IMPERSONATE_MS = 60 * 60 * 1000; // 1 ชั่วโมง
// "จดจำเครื่องนี้" — cookie ถาวร + อายุคงที่ 30 วันนับจาก login (ไม่ต่ออายุ ครบแล้ว login ใหม่)
export const REMEMBER_MS = 30 * 24 * 60 * 60 * 1000;
// คุกกี้แอดมินระบบ — หมดอายุเอง ต้อง login ใหม่
const ADMIN_MS = 12 * 60 * 60 * 1000;

export function authSecret(): string {
  const s = process.env.AUTH_SECRET;
  if (!s) throw new Error("ยังไม่ได้ตั้ง AUTH_SECRET");
  return s;
}

// ---------- password / PIN ----------
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const hashBuf = Buffer.from(hash, "hex");
  const testBuf = scryptSync(password, salt, 64);
  return hashBuf.length === testBuf.length && timingSafeEqual(hashBuf, testBuf);
}

function safeEqual(a: string, b: string): boolean {
  const x = createHmac("sha256", "cmp").update(a).digest();
  const y = createHmac("sha256", "cmp").update(b).digest();
  return timingSafeEqual(x, y);
}

// ---------- session ----------
export async function createSession(userId: string, remember = false): Promise<void> {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + (remember ? REMEMBER_MS : IDLE_MS));
  await prisma.session.create({ data: { token, userId, expiresAt } });
  const jar = await cookies();
  jar.delete(ADMIN_COOKIE); // ล็อกอินร้าน → เคลียร์คุกกี้แอดมิน (กันสับสน)
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    ...(remember ? { expires: expiresAt } : {}),
    secure: process.env.NODE_ENV === "production",
  });
}

export async function destroySession(): Promise<void> {
  // หมายเหตุ: ลบคุกกี้แอดมินด้วย — ออกจากระบบ = ออกทั้งหมด
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await prisma.session.deleteMany({ where: { token } });
  jar.delete(SESSION_COOKIE);
  jar.delete(ADMIN_COOKIE);
}

/** คืน user + organization + token ของเซสชันปัจจุบัน (หรือ null ถ้าไม่ล็อกอิน/หมดอายุ) */
export const getCurrentUser = cache(async () => {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { token },
    include: { user: { include: { organization: true } } },
  });
  if (!session || session.expiresAt < new Date() || !session.user.isActive) return null;

  // เข้าจัดการแทน: ใช้ได้เฉพาะตอนยังมีคุกกี้แอดมินที่ถูกต้อง · ไม่ต่ออายุ (ครบ 1 ชม. ต้องกดเข้าใหม่จากหน้าแอดมิน)
  if (session.impersonatedBy) {
    if (!(await isAdmin())) return null;
    return { ...session.user, sessionToken: token, staffId: session.staffId, impersonatedBy: session.impersonatedBy as string | null };
  }

  // session แบบ "จดจำ" (หมดอายุไกลกว่า idle + 1 ชม.) → อายุคงที่ 30 วัน ไม่ต่อ
  const now = Date.now();
  if (session.expiresAt.getTime() - now <= IDLE_MS + 60 * 60 * 1000) {
    // sliding idle: ตั้งวันหมดอายุ = ตอนนี้ + IDLE เสมอ (เขียน DB เฉพาะเมื่อคลาดเกิน 10 นาที)
    const target = now + IDLE_MS;
    if (Math.abs(session.expiresAt.getTime() - target) > 10 * 60 * 1000) {
      prisma.session.update({ where: { token }, data: { expiresAt: new Date(target) } }).catch(() => {});
    }
  }
  return { ...session.user, sessionToken: token, staffId: session.staffId, impersonatedBy: null as string | null };
});

// ---------- โหมดพนักงาน (PIN) ----------
// เก็บที่ Session.staffId ฝั่งเซิร์ฟเวอร์ → พนักงานลบ cookie เองไม่ได้ทำให้กลายเป็นเจ้าของ (จะหลุดออกจากระบบแทน)
/** ตั้ง/ล้างพนักงานที่ใช้เซสชันนี้อยู่ (null = กลับเป็นสิทธิ์เจ้าของ) */
export async function setSessionStaff(sessionToken: string, staffId: string | null): Promise<void> {
  await prisma.session.update({ where: { token: sessionToken }, data: { staffId } });
}

/** แอดมินระบบเข้าจัดการแทนร้าน: สร้างเซสชันในนามเจ้าของร้าน โดยไม่ลบคุกกี้แอดมิน */
export async function createImpersonationSession(userId: string, adminEmail: string): Promise<void> {
  const jar = await cookies();
  // ปิดเซสชันเข้าจัดการแทนอันเก่าบนเครื่องนี้ (ถ้ามี) ก่อนเปิดอันใหม่
  const old = jar.get(SESSION_COOKIE)?.value;
  if (old) await prisma.session.deleteMany({ where: { token: old, impersonatedBy: { not: null } } });
  const token = randomBytes(32).toString("hex");
  await prisma.session.create({ data: { token, userId, expiresAt: new Date(Date.now() + IMPERSONATE_MS), impersonatedBy: adminEmail } });
  jar.set(SESSION_COOKIE, token, { httpOnly: true, sameSite: "lax", path: "/", secure: process.env.NODE_ENV === "production" });
  jar.delete(SHOP_COOKIE); // เริ่มที่ร้านแรกของบัญชีนั้นเสมอ (คุกกี้สาขาเดิมเป็นของบัญชีอื่น)
}

/** จบการเข้าจัดการแทน: ลบเฉพาะเซสชันแบบเข้าจัดการแทน · คุกกี้แอดมินยังอยู่ */
export async function endImpersonationSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await prisma.session.deleteMany({ where: { token, impersonatedBy: { not: null } } });
  jar.delete(SESSION_COOKIE);
  jar.delete(SHOP_COOKIE);
}

// ================== แอดมินระบบ (env-only, แยกจากบัญชีร้าน) ==================
// ตั้งใน ENV: ADMIN_EMAIL, ADMIN_PASSWORD — สมัครผ่าน /signup ไม่ได้
// คุกกี้ = <หมดอายุ ms>.<ลายเซ็น> → หมดอายุเองใน 12 ชม. · เปลี่ยน ADMIN_PASSWORD = คุกกี้เก่าใช้ไม่ได้ทันที
function adminSig(exp: number): string | null {
  const email = process.env.ADMIN_EMAIL;
  const pass = process.env.ADMIN_PASSWORD;
  if (!email || !pass) return null;
  return createHmac("sha256", `${authSecret()}:${pass}`).update(`admin:${email.toLowerCase()}:${exp}`).digest("base64url");
}

export function verifyAdmin(email: string, password: string): boolean {
  const e = process.env.ADMIN_EMAIL;
  const p = process.env.ADMIN_PASSWORD;
  if (!e || !p) return false;
  return safeEqual(email.trim().toLowerCase(), e.toLowerCase()) && safeEqual(password, p);
}

export async function setAdminCookie(): Promise<void> {
  const exp = Date.now() + ADMIN_MS;
  const sig = adminSig(exp);
  if (!sig) return;
  const jar = await cookies();
  jar.set(ADMIN_COOKIE, `${exp}.${sig}`, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
  });
}

/** true ถ้า request ปัจจุบันเป็นแอดมินระบบ (คุกกี้ลายเซ็นถูกและยังไม่หมดอายุ) */
export async function isAdmin(): Promise<boolean> {
  const raw = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!raw) return false;
  const i = raw.indexOf(".");
  const exp = Number(raw.slice(0, i));
  if (i < 1 || !Number.isFinite(exp) || exp < Date.now()) return false;
  const sig = adminSig(exp);
  return !!sig && safeEqual(raw.slice(i + 1), sig);
}
