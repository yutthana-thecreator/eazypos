// สร้าง PromptPay QR (มาตรฐาน EMVCo ของธนาคารแห่งประเทศไทย)
// ใช้ 2 ที่: (1) ลูกค้าจ่ายค่าอาหาร/สินค้าให้ร้าน → Shop.promptpayId
//            (2) ร้านจ่ายค่าแพ็ก EzyPOS → เลขของระบบ (env PROMPTPAY_ID)
// Shop.promptpayId เก็บได้ 2 แบบ: เลข PromptPay (10/13 หลัก) หรือรหัส "QR รับเงิน" ของร้านแบบ EMVCo
// (เช่น K SHOP ของกสิกร ขึ้นต้น 000201) → ใส่ยอดบิลให้อัตโนมัติ เงินเข้าบัญชีร้านค้า K SHOP และแอป K SHOP แจ้งเตือน/พูดยอดเอง
import QRCode from "qrcode";

/** true ถ้าเป็นเบอร์มือถือ 10 หลัก, เลขประจำตัว 13 หลัก หรือรหัส QR ร้านแบบ EMVCo (K SHOP ฯลฯ) */
export function validPromptpayId(id: string): boolean {
  if (isShopQrPayload(id)) return true;
  const s = String(id ?? "");
  if (/^\s*000201/.test(s)) return false; // หน้าตาเป็นรหัส QR แต่ไม่ผ่านการตรวจ → ไม่ใช่เลข PromptPay
  const digits = s.replace(/[^0-9]/g, "");
  return digits.length === 10 || digits.length === 13;
}

/** รหัส QR รับเงินของร้าน (EMVCo) ที่ใช้ได้: ขึ้นต้น 000201 · แยก TLV ได้ครบ · CRC ถูก */
export function isShopQrPayload(v: string): boolean {
  const s = String(v ?? "").trim();
  if (!s.startsWith("000201") || s.length < 30 || s.length > 512) return false;
  return parseEmv(s) !== null && crc16(s.slice(0, -4)) === s.slice(-4).toUpperCase();
}

/** ชื่อร้านใน QR (tag 59) — แสดงให้เจ้าของเห็นว่าเป็น QR ของใคร */
export function shopQrMerchantName(v: string): string {
  const t = isShopQrPayload(v) ? parseEmv(String(v).trim()) : null;
  return t?.find(([tag]) => tag === "59")?.[1] ?? "";
}

function parseEmv(payload: string): [string, string][] | null {
  const out: [string, string][] = [];
  let i = 0;
  while (i + 4 <= payload.length) {
    const tag = payload.slice(i, i + 2);
    const len = Number(payload.slice(i + 2, i + 4));
    if (!/^\d{2}$/.test(tag) || !/^\d{2}$/.test(payload.slice(i + 2, i + 4)) || i + 4 + len > payload.length) return null;
    out.push([tag, payload.slice(i + 4, i + 4 + len)]);
    i += 4 + len;
  }
  return i === payload.length ? out : null;
}

/** ใส่ยอดลง QR ร้าน: ตั้ง 01=12 (dynamic) · แทน/ใส่ 54 · คำนวณ CRC ใหม่ · tag อื่นคงเดิม (วิธีเดียวกับ Foodville ที่ใช้กับ K SHOP แล้ว) */
export function shopQrWithAmount(payload: string, amountTHB: number): string | null {
  const s = String(payload ?? "").trim();
  if (!isShopQrPayload(s)) return null;
  const rows = parseEmv(s)!
    .filter(([t]) => t !== "54" && t !== "63")
    .map(([t, v]): [string, string] => (t === "01" && amountTHB > 0 ? [t, "12"] : [t, v]));
  if (amountTHB > 0) rows.push(["54", amountTHB.toFixed(2)]);
  rows.sort((a, b) => Number(a[0]) - Number(b[0]));
  const body = rows.map(([t, v]) => tlv(t, v)).join("") + "6304";
  return body + crc16(body);
}

export function platformPromptpayId(): string {
  return process.env.PROMPTPAY_ID || "";
}

function tlv(id: string, value: string): string {
  return id + value.length.toString().padStart(2, "0") + value;
}

function crc16(data: string): string {
  let crc = 0xffff;
  for (let i = 0; i < data.length; i++) {
    crc ^= data.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
      crc &= 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

// เบอร์โทร → 0066xxxxxxxxx (13 หลัก) · เลขบัตร/เลขผู้เสียภาษี 13 หลัก → ใช้ตรง
function formatTarget(id: string): { tag: string; value: string } {
  const digits = id.replace(/[^0-9]/g, "");
  if (digits.length >= 13) return { tag: "02", value: digits };
  const phone = ("0000000000000" + digits.replace(/^0/, "66")).slice(-13);
  return { tag: "01", value: phone };
}

/** payload ของ PromptPay แบบระบุยอด (dynamic QR) · ถ้า target เป็นรหัส QR ร้าน (K SHOP) → ใส่ยอดลง QR นั้น */
export function promptPayPayload(target: string, amountTHB: number): string {
  const shopQr = shopQrWithAmount(target, amountTHB);
  if (shopQr) return shopQr;
  const t = formatTarget(target);
  const merchant = tlv("29", tlv("00", "A000000677010111") + tlv(t.tag, t.value));
  const data =
    tlv("00", "01") +
    tlv("01", "12") + // dynamic (จ่ายครั้งเดียว ตามยอด)
    merchant +
    tlv("58", "TH") +
    tlv("53", "764") + // THB
    tlv("54", amountTHB.toFixed(2));
  return data + "6304" + crc16(data + "6304");
}

/** QR เป็น data URL (PNG) */
export async function promptPayQrDataUrl(target: string, amountTHB: number): Promise<string> {
  return QRCode.toDataURL(promptPayPayload(target, amountTHB), { width: 360, margin: 1, errorCorrectionLevel: "M" });
}
