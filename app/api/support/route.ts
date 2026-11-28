import { apiError, readJson, requireApi, str } from "@/lib/context";
import { fail, ok } from "@/lib/http";
import { escHtml, sendEmail } from "@/lib/email";
import { getPlan } from "@/lib/plans";
import { rateLimited, rateLimitMessage, recordRate } from "@/lib/rateLimit";
import { SUPPORT_TOPICS, supportInbox } from "@/lib/support";

export const runtime = "nodejs";

// ฟอร์ม "ขอความช่วยเหลือ" ในแอป → ส่งอีเมลถึงฝ่ายช่วยเหลือ (ตอบกลับ = อีเมลเจ้าของบัญชี)
// ใช้ได้แม้แพ็กหมดอายุ (allowInactive) — ร้านที่ติดปัญหาจ่ายเงินต้องติดต่อเราได้
export async function POST(req: Request) {
  const g = await requireApi(undefined, { allowInactive: true });
  if (g.error) return g.error;
  const { user, org, shop, role, actorName, staff } = g.ctx;
  try {
    const b = await readJson(req);
    const topic = SUPPORT_TOPICS.find((t) => t.key === b.topic) ?? SUPPORT_TOPICS[SUPPORT_TOPICS.length - 1];
    const message = str(b.message, 3000);
    const contact = str(b.contact, 120);
    if (message.length < 5) return apiError("กรุณาเล่ารายละเอียดสั้น ๆ ว่าต้องการให้ช่วยเรื่องอะไร");

    const inbox = supportInbox();
    if (!inbox) return apiError("ระบบยังไม่ได้ตั้งอีเมลฝ่ายช่วยเหลือ กรุณาติดต่อทีมงานทางช่องทางด้านบน", 503);

    if (await rateLimited("support", user.id)) return apiError(rateLimitMessage("support", false), 429);
    await recordRate("support", user.id);

    const ua = str(req.headers.get("user-agent"), 200);
    const plan = getPlan(org.plan);
    const row = (k: string, v: string) => `<tr><td style="padding:4px 10px 4px 0;color:#6b675d;white-space:nowrap">${k}</td><td style="padding:4px 0">${escHtml(v)}</td></tr>`;
    const r = await sendEmail({
      to: inbox,
      replyTo: user.email,
      subject: `[EazyPOS ช่วยเหลือ] ${topic.th} — ${org.name}`,
      html: `<div style="font-family:system-ui,sans-serif;max-width:620px;color:#1c1b18">
  <h2 style="margin:0 0 10px">${escHtml(topic.th)}</h2>
  <div style="white-space:pre-wrap;padding:12px;border:1px solid #e3e0d8;border-radius:8px;background:#faf9f6">${escHtml(message)}</div>
  <table style="margin-top:14px;font-size:14px">
    ${row("ร้าน", `${org.name} / สาขา ${shop.name}`)}
    ${row("ผู้แจ้ง", `${actorName}${staff ? " (โหมดพนักงาน)" : ""} · ${role}`)}
    ${row("อีเมลบัญชี", user.email)}
    ${contact ? row("ติดต่อกลับทาง", contact) : ""}
    ${row("แพ็กเกจ", `${plan.name.th} · ${org.planStatus}${org.currentPeriodEnd ? ` · หมด ${org.currentPeriodEnd.toISOString().slice(0, 10)}` : ""}${org.trialEndsAt ? ` · ทดลองถึง ${org.trialEndsAt.toISOString().slice(0, 10)}` : ""}`)}
    ${row("อุปกรณ์", ua)}
    ${row("รหัสร้าน", `${org.id} / ${shop.id}`)}
  </table>
  <p style="color:#6b675d;font-size:13px">กด "ตอบกลับ" เพื่อตอบลูกค้าทางอีเมลได้ทันที</p>
</div>`,
    });
    if (!r.ok) {
      console.error("support email failed:", r.message);
      return apiError("ส่งไม่สำเร็จ กรุณาลองใหม่ หรือติดต่อทีมงานทางช่องทางด้านบน", 502);
    }
    // สำเนาถึงผู้แจ้ง (ไม่สำเร็จก็ไม่เป็นไร — คำขอถึงทีมแล้ว)
    await sendEmail({
      to: user.email,
      subject: "EazyPOS ได้รับคำขอความช่วยเหลือของคุณแล้ว",
      html: `<div style="font-family:system-ui,sans-serif;max-width:560px;color:#1c1b18">
  <p>เราได้รับเรื่อง <b>${escHtml(topic.th)}</b> ของร้าน ${escHtml(org.name)} แล้ว ทีมงานจะติดต่อกลับโดยเร็ว</p>
  <div style="white-space:pre-wrap;padding:12px;border:1px solid #e3e0d8;border-radius:8px;background:#faf9f6">${escHtml(message)}</div>
  <p style="color:#6b675d;font-size:13px">ต้องการเพิ่มรายละเอียด ตอบกลับอีเมลนี้ได้เลย</p>
</div>`,
      replyTo: inbox,
    }).catch(() => null);
    return ok();
  } catch (e) {
    return fail(e);
  }
}
