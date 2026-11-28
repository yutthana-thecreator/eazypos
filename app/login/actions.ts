"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { verifyPassword, createSession, verifyAdmin, setAdminCookie } from "@/lib/auth";
import { rateLimited, recordRate, rateLimitMessage } from "@/lib/rateLimit";
import { getLang } from "@/lib/i18n-server";

// values = ค่าที่กรอกไว้ ส่งกลับไปใส่ฟอร์มใหม่ (React 19 ล้างฟอร์มหลัง action) · ไม่ส่งรหัสผ่านกลับ
export type LoginState = { error?: string; values?: { email: string; remember: boolean } };

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const en = (await getLang()) === "en";
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const remember = formData.get("remember") === "on";
  const fail = (error: string): LoginState => ({ error, values: { email, remember } });

  if (!email || !password) return fail(en ? "Enter your email and password" : "กรอกอีเมลและรหัสผ่าน");

  // กันเดารหัสผ่าน (รวมบัญชีแอดมิน): ผิดครบโควตาต่อ IP → ปิดชั่วคราว
  if (await rateLimited("login")) return fail(rateLimitMessage("login", en));

  // แอดมินระบบ (env-only) ก่อน
  if (verifyAdmin(email, password)) {
    await setAdminCookie();
    redirect("/admin");
  }

  const user = await prisma.appUser.findUnique({ where: { email } });
  if (!user || !user.isActive || !verifyPassword(password, user.passwordHash)) {
    await recordRate("login");
    return fail(en ? "Incorrect email or password" : "อีเมลหรือรหัสผ่านไม่ถูกต้อง");
  }

  await createSession(user.id, remember);
  redirect("/pos");
}
