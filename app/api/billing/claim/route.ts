import { prisma } from "@/lib/db";
import { apiError, readJson, requireApi } from "@/lib/context";
import { validatePlanChoice } from "@/lib/billing";
import { sendAdminPaymentNotice } from "@/lib/email";
import { fail, ok } from "@/lib/http";
import { planPrice } from "@/lib/plans";

export const runtime = "nodejs";

// ร้านกด "โอนแล้ว" → สร้างคำขอชำระเงิน (รอแอดมินระบบตรวจยอดแล้วยืนยัน) + แจ้งแอดมินทางอีเมล
export async function POST(req: Request) {
  const g = await requireApi("admin", { allowInactive: true });
  if (g.error) return g.error;
  const { org } = g.ctx;
  try {
    const choice = await validatePlanChoice(org.id, await readJson(req));
    if (!choice.ok) return apiError(choice.message, choice.status);
    const amount = planPrice(choice.target, choice.cycle);

    // มีคำขอค้างอยู่แล้ว → แก้ตัวเดิม (กันสร้างซ้ำ)
    const existing = await prisma.paymentRequest.findFirst({ where: { orgId: org.id, status: "pending" } });
    if (existing) await prisma.paymentRequest.update({ where: { id: existing.id }, data: { plan: choice.plan, cycle: choice.cycle, amount } });
    else await prisma.paymentRequest.create({ data: { orgId: org.id, plan: choice.plan, cycle: choice.cycle, amount } });

    sendAdminPaymentNotice({
      orgName: org.name,
      planName: choice.target.name.th,
      cycleLabel: choice.cycle === "yearly" ? "รายปี" : "รายเดือน",
      amount,
    }).catch((e) => console.error("admin notice failed:", (e as Error).message));
    return ok();
  } catch (e) {
    return fail(e);
  }
}
