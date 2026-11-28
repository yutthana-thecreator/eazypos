"use server";

import { prisma } from "@/lib/db";
import { getLang } from "@/lib/i18n-server";
import { sendEmail, escHtml } from "@/lib/email";
import { makeResetToken, RESET_TTL_MS } from "@/lib/passwordReset";
import { rateLimited, recordRate, rateLimitMessage } from "@/lib/rateLimit";

export type ForgotState = { error?: string; sent?: boolean; values?: { email: string } };

// ขอลิงก์ตั้งรหัสใหม่ — ตอบแบบเดียวกันเสมอ ไม่บอกว่ามีอีเมลนี้ในระบบหรือไม่ (กันไล่เดาอีเมลลูกค้า)
export async function forgotAction(_prev: ForgotState, formData: FormData): Promise<ForgotState> {
  const en = (await getLang()) === "en";
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!email) return { error: en ? "Enter your email" : "กรอกอีเมล", values: { email } };

  if (await rateLimited("forgot")) return { error: rateLimitMessage("forgot", en), values: { email } };
  await recordRate("forgot");

  const user = await prisma.appUser.findUnique({ where: { email } });
  if (user && user.isActive) {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "";
    const link = `${appUrl}/reset-password?token=${encodeURIComponent(makeResetToken(user))}`;
    const mins = Math.round(RESET_TTL_MS / 60000);
    const r = await sendEmail({
      to: user.email,
      subject: en ? "Reset your EazyPOS password" : "ตั้งรหัสผ่านใหม่ EazyPOS",
      html: `<div style="font-family:system-ui,sans-serif;max-width:520px;margin:auto;color:#1c1b18">
  <h2 style="margin:0 0 12px">${en ? "Reset your password" : "ตั้งรหัสผ่านใหม่"}</h2>
  <p>${en ? `We received a request to reset the password for ${escHtml(user.email)}.` : `มีคำขอตั้งรหัสผ่านใหม่สำหรับบัญชี ${escHtml(user.email)}`}</p>
  <p style="margin:24px 0"><a href="${link}" style="background:#0f766e;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600">${en ? "Set a new password" : "ตั้งรหัสผ่านใหม่"}</a></p>
  <p style="color:#6b675d;font-size:13px">${en ? `This link expires in ${mins} minutes. If you didn't ask for this, ignore this email; your password stays the same.` : `ลิงก์หมดอายุใน ${mins} นาที ถ้าคุณไม่ได้ขอ ไม่ต้องทำอะไร รหัสผ่านเดิมยังใช้ได้`}</p>
</div>`,
    });
    if (!r.ok) console.error("password reset email failed:", r.message);
  }
  return { sent: true };
}
