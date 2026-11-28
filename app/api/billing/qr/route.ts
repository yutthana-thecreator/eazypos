import { apiError, readJson, requireApi } from "@/lib/context";
import { validatePlanChoice } from "@/lib/billing";
import { fail, ok } from "@/lib/http";
import { planPrice } from "@/lib/plans";
import { platformPromptpayId, promptPayQrDataUrl, validPromptpayId } from "@/lib/promptpay";

export const runtime = "nodejs";

// QR ค่าแพ็ก (PromptPay ของระบบ) — ยังไม่บันทึกอะไร · allowInactive: แพ็กหมดอายุต้องจ่ายต่ออายุได้
export async function POST(req: Request) {
  const g = await requireApi("admin", { allowInactive: true });
  if (g.error) return g.error;
  try {
    if (!validPromptpayId(platformPromptpayId())) return apiError("ระบบชำระเงินยังไม่ได้ตั้งค่า กรุณาติดต่อผู้ดูแลระบบ", 400);
    const choice = await validatePlanChoice(g.ctx.org.id, await readJson(req));
    if (!choice.ok) return apiError(choice.message, choice.status);
    const amount = planPrice(choice.target, choice.cycle);
    return ok({ amount, qrDataUrl: await promptPayQrDataUrl(platformPromptpayId(), amount) });
  } catch (e) {
    return fail(e);
  }
}
