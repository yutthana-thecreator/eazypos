// ช่องทางติดต่อฝ่ายช่วยเหลือ — ตั้งค่าใน env ของ Vercel (ไม่ตั้ง = ไม่แสดงช่องทางนั้น)
//   SUPPORT_LINE_ID   เช่น @ezypos           SUPPORT_LINE_URL  เช่น https://lin.ee/xxxx (ไม่ตั้ง = สร้างจาก LINE ID)
//   SUPPORT_PHONE     เช่น 081-234-5678      SUPPORT_EMAIL     อีเมลที่ลูกค้าเห็น/ส่งหาได้
//   SUPPORT_HOURS     เช่น ทุกวัน 09:00–21:00
//   SUPPORT_INBOX     อีเมลรับคำขอจากฟอร์มในแอป (ไม่ตั้ง = ใช้ SUPPORT_EMAIL แล้วค่อย ADMIN_EMAIL) — ไม่แสดงให้ลูกค้าเห็น

export type SupportContact = {
  lineId: string;
  lineUrl: string;
  phone: string;
  email: string;
  hours: string;
};

const clean = (v: string | undefined, max = 120) => (v ?? "").trim().slice(0, max);

export function supportContact(): SupportContact {
  const lineId = clean(process.env.SUPPORT_LINE_ID, 40);
  const lineUrl = clean(process.env.SUPPORT_LINE_URL, 200) || (lineId ? `https://line.me/R/ti/p/${encodeURIComponent(lineId.startsWith("@") ? lineId : `~${lineId}`)}` : "");
  return {
    lineId,
    lineUrl: /^https:\/\//.test(lineUrl) ? lineUrl : "",
    phone: clean(process.env.SUPPORT_PHONE, 30),
    email: clean(process.env.SUPPORT_EMAIL, 120),
    hours: clean(process.env.SUPPORT_HOURS, 80),
  };
}

/** ปลายทางของฟอร์มขอความช่วยเหลือ (ฝั่งเซิร์ฟเวอร์เท่านั้น) */
export function supportInbox(): string {
  return clean(process.env.SUPPORT_INBOX) || clean(process.env.SUPPORT_EMAIL) || clean(process.env.ADMIN_EMAIL);
}

export const SUPPORT_TOPICS = [
  { key: "howto", th: "สอบถามวิธีใช้งาน", en: "How do I…" },
  { key: "problem", th: "แจ้งปัญหา / ระบบทำงานผิดปกติ", en: "Report a problem" },
  { key: "billing", th: "แพ็กเกจและการชำระเงิน", en: "Plan & payment" },
  { key: "hardware", th: "เครื่องพิมพ์ / เครื่องสแกน", en: "Printer / scanner" },
  { key: "suggest", th: "เสนอแนะฟีเจอร์", en: "Feature request" },
  { key: "other", th: "อื่น ๆ", en: "Other" },
] as const;

export type SupportTopic = (typeof SUPPORT_TOPICS)[number]["key"];
