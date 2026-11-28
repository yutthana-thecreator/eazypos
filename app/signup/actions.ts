"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { hashPassword, createSession } from "@/lib/auth";
import { rateLimited, recordRate, rateLimitMessage } from "@/lib/rateLimit";
import { getLang } from "@/lib/i18n-server";
import { TRIAL_DAYS } from "@/lib/plans";

// values = ค่าที่กรอกไว้ ส่งกลับไปใส่ฟอร์มใหม่ (React 19 ล้างฟอร์มหลัง action) · ไม่ส่งรหัสผ่านกลับ
export type SignupState = { error?: string; values?: { shopName: string; shopType: string; fullName: string; email: string } };

export async function signupAction(_prev: SignupState, formData: FormData): Promise<SignupState> {
  const en = (await getLang()) === "en";
  const shopName = String(formData.get("shopName") ?? "").trim().slice(0, 80);
  const shopType = formData.get("shopType") === "retail" ? "retail" : "restaurant";
  const fullName = String(formData.get("fullName") ?? "").trim().slice(0, 80);
  const email = String(formData.get("email") ?? "").trim().toLowerCase().slice(0, 200);
  const password = String(formData.get("password") ?? "");
  const fail = (error: string): SignupState => ({ error, values: { shopName, shopType, fullName, email } });

  if (!shopName || !email || !password) return fail(en ? "Please fill in all required fields" : "กรอกข้อมูลไม่ครบ");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail(en ? "Invalid email address" : "อีเมลไม่ถูกต้อง");
  if (password.length < 8) return fail(en ? "Password must be at least 8 characters" : "รหัสผ่านอย่างน้อย 8 ตัวอักษร");

  // กันบอทสมัครรัว ๆ
  if (await rateLimited("signup")) return fail(rateLimitMessage("signup", en));

  const existing = await prisma.appUser.findUnique({ where: { email } });
  if (existing) return fail(en ? "This email is already registered" : "อีเมลนี้ถูกใช้แล้ว");

  const trialEndsAt = new Date(Date.now() + TRIAL_DAYS * 24 * 3600 * 1000);
  const restaurant = shopType === "restaurant";
  const user = await prisma.$transaction(async (tx) => {
    const org = await tx.organization.create({ data: { name: shopName, plan: "small", planStatus: "trialing", trialEndsAt } });
    // ร้านค้าปลีก: ไม่ใช้จอครัว/QR สั่งเอง (เปิดเองได้ที่ตั้งค่าร้าน)
    await tx.shop.create({ data: { orgId: org.id, name: shopName, shopType, useKitchen: restaurant, qrOrdering: restaurant } });
    return tx.appUser.create({
      data: { orgId: org.id, name: fullName || null, email, passwordHash: hashPassword(password), role: "owner" },
    });
  });

  await recordRate("signup");
  await createSession(user.id, true);
  redirect("/products?welcome=1");
}
