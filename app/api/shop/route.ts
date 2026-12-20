import { prisma } from "@/lib/db";
import { apiError, readJson, requireApi, str } from "@/lib/context";
import { fail, ok } from "@/lib/http";
import { isShopQrPayload, validPromptpayId } from "@/lib/promptpay";
import { asShopType } from "@/lib/shopTypes";

export const runtime = "nodejs";

// แก้ตั้งค่าร้านที่กำลังดูอยู่
export async function PATCH(req: Request) {
  const g = await requireApi("admin");
  if (g.error) return g.error;
  try {
    const b = await readJson(req);
    const name = str(b.name, 80);
    if (!name) return apiError("กรอกชื่อร้าน");
    // เลข PromptPay หรือรหัส "QR รับเงิน" ของร้าน (K SHOP ฯลฯ ขึ้นต้น 000201)
    const ppRaw = str(b.promptpayId, 512).replace(/\s+/g, "");
    const promptpayId = ppRaw.startsWith("000201") ? ppRaw : ppRaw.replace(/[^0-9]/g, "");
    if (promptpayId.startsWith("000201") && !isShopQrPayload(promptpayId)) return apiError("รหัส QR รับเงินไม่ถูกต้อง — คัดลอกจากแอป K SHOP ให้ครบทั้งชุด");
    if (promptpayId && !validPromptpayId(promptpayId)) return apiError("เลข PromptPay ต้องเป็นเบอร์มือถือ 10 หลัก หรือเลขประจำตัว 13 หลัก");
    const vatRate = Number(b.vatRate);
    if (![0, 7].includes(vatRate)) return apiError("VAT ต้องเป็น 0 หรือ 7");
    await prisma.shop.update({
      where: { id: g.ctx.shop.id },
      data: {
        name,
        shopType: asShopType(b.shopType),
        address: str(b.address, 300),
        phone: str(b.phone, 30),
        taxId: str(b.taxId, 20),
        promptpayId,
        receiptFooter: str(b.receiptFooter, 200),
        paperWidth: Number(b.paperWidth) === 58 ? 58 : 80,
        vatRate,
        useKitchen: b.useKitchen === true,
        qrOrdering: b.qrOrdering === true,
        useQueue: b.useQueue === true,
        ...(b.qrPayMode === "before" || b.qrPayMode === "later" ? { qrPayMode: b.qrPayMode } : {}),
      },
    });
    return ok();
  } catch (e) {
    return fail(e);
  }
}
