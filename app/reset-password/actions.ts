"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getLang } from "@/lib/i18n-server";
import { hashPassword } from "@/lib/auth";
import { verifyResetToken } from "@/lib/passwordReset";

export type ResetState = { error?: string };

export async function resetAction(_prev: ResetState, formData: FormData): Promise<ResetState> {
  const en = (await getLang()) === "en";
  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (password.length < 8) return { error: en ? "Password must be at least 8 characters" : "รหัสผ่านอย่างน้อย 8 ตัวอักษร" };
  if (password !== confirm) return { error: en ? "Passwords don't match" : "รหัสผ่านทั้งสองช่องไม่ตรงกัน" };

  const user = await verifyResetToken(token);
  if (!user) return { error: en ? "This link is invalid or has expired. Request a new one." : "ลิงก์ไม่ถูกต้องหรือหมดอายุแล้ว กรุณาขอลิงก์ใหม่" };

  // เปลี่ยนรหัส + ออกจากระบบทุกเครื่อง (กันคนที่แอบใช้รหัสเดิมค้างอยู่)
  await prisma.$transaction([
    prisma.appUser.update({ where: { id: user.id }, data: { passwordHash: hashPassword(password) } }),
    prisma.session.deleteMany({ where: { userId: user.id } }),
  ]);
  redirect("/login?reset=1");
}
