// ส่งอีเมลผ่าน Resend — ตั้ง env: RESEND_API_KEY, EMAIL_FROM
const KEY = process.env.RESEND_API_KEY || "";
const FROM = process.env.EMAIL_FROM || "onboarding@resend.dev";

export function emailConfigured(): boolean {
  return KEY.length > 0;
}

export function escHtml(s: string): string {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
}

export async function sendEmail(opts: { to: string; subject: string; html: string; replyTo?: string }): Promise<{ ok: boolean; message?: string }> {
  if (!KEY) return { ok: false, message: "ยังไม่ได้ตั้ง RESEND_API_KEY" };
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: FROM,
      to: [opts.to],
      subject: opts.subject,
      html: opts.html,
      ...(opts.replyTo ? { reply_to: opts.replyTo } : {}),
    }),
  });
  if (!res.ok) {
    const t = await res.text();
    return { ok: false, message: `Resend HTTP ${res.status}: ${t.slice(0, 200)}` };
  }
  return { ok: true };
}

/** แจ้งแอดมินระบบว่ามีร้านกด "โอนแล้ว" รอยืนยัน (ไม่ตั้ง ADMIN_EMAIL/RESEND = ข้าม) */
export async function sendAdminPaymentNotice(d: { orgName: string; planName: string; cycleLabel: string; amount: number }): Promise<void> {
  const to = process.env.ADMIN_EMAIL;
  if (!to || !KEY) return;
  await sendEmail({
    to,
    subject: `EazyPOS: ${d.orgName} แจ้งโอน ${d.amount.toLocaleString("th-TH")} บาท`,
    html: `<p>ร้าน <b>${escHtml(d.orgName)}</b> แจ้งโอนค่าแพ็ก ${escHtml(d.planName)} (${escHtml(d.cycleLabel)}) ${d.amount.toLocaleString("th-TH")} บาท</p><p>ตรวจยอดเข้าบัญชีแล้วยืนยันที่หน้า /admin</p>`,
  });
}
