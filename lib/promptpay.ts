// สร้าง PromptPay QR (มาตรฐาน EMVCo ของธนาคารแห่งประเทศไทย)
// ใช้ 2 ที่: (1) ลูกค้าจ่ายค่าอาหาร/สินค้าให้ร้าน → เลข PromptPay ของร้าน (Shop.promptpayId)
//            (2) ร้านจ่ายค่าแพ็ก EazyPOS → เลขของระบบ (env PROMPTPAY_ID)
import QRCode from "qrcode";

/** true ถ้าเป็นเบอร์มือถือ 10 หลัก หรือเลขประจำตัว 13 หลัก */
export function validPromptpayId(id: string): boolean {
  const digits = String(id ?? "").replace(/[^0-9]/g, "");
  return digits.length === 10 || digits.length === 13;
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

/** payload ของ PromptPay แบบระบุยอด (dynamic QR) */
export function promptPayPayload(target: string, amountTHB: number): string {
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
