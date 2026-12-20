import { apiError, readJson, requireApi } from "@/lib/context";
import { fail, ok } from "@/lib/http";
import { parseMoney } from "@/lib/money";
import { isShopQrPayload, promptPayQrDataUrl, shopQrMerchantName, validPromptpayId } from "@/lib/promptpay";

export const runtime = "nodejs";

// QR PromptPay ของร้าน ตามยอดบิล — ลูกค้าสแกนจ่าย แล้วพนักงานตรวจยอดเข้าก่อนกดยืนยันรับเงิน
export async function POST(req: Request) {
  const g = await requireApi("sell");
  if (g.error) return g.error;
  try {
    const { shop } = g.ctx;
    if (!validPromptpayId(shop.promptpayId)) return apiError("ยังไม่ได้ตั้งเลข PromptPay ของร้าน (เมนู ตั้งค่าร้าน)", 400, "no_promptpay");
    const amount = parseMoney((await readJson(req)).amount, 2_000_000);
    if (amount === null || amount <= 0) return apiError("ยอดเงินไม่ถูกต้อง");
    // ร้านที่ใช้ QR รับเงิน K SHOP: ส่งชื่อร้านใน QR ไปแสดง (ไม่ส่งรหัส QR ดิบ)
    const shopQr = isShopQrPayload(shop.promptpayId);
    return ok({ qrDataUrl: await promptPayQrDataUrl(shop.promptpayId, amount), amount, promptpayId: shopQr ? "" : shop.promptpayId, merchant: shopQr ? shopQrMerchantName(shop.promptpayId) : "" });
  } catch (e) {
    return fail(e);
  }
}
