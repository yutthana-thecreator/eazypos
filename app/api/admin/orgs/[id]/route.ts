import { prisma } from "@/lib/db";
import { isAdmin } from "@/lib/auth";
import { apiError, readJson, str } from "@/lib/context";
import { fail, ok } from "@/lib/http";
import { PLAN_IDS, type PlanId } from "@/lib/plans";

export const runtime = "nodejs";

// แอดมินระบบจัดการบัญชีร้าน: ระงับ/ปลดระงับ · ต่อวันทดลอง · ตั้งแพ็ก+วันหมดอายุเอง
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return apiError("ไม่มีสิทธิ์", 401);
  try {
    const { id } = await params;
    const b = await readJson(req);
    const action = str(b.action, 20);
    const org = await prisma.organization.findUnique({ where: { id } });
    if (!org) return apiError("ไม่พบบัญชี", 404);

    if (action === "suspend" || action === "unsuspend") {
      await prisma.organization.update({ where: { id }, data: { suspended: action === "suspend" } });
      return ok();
    }
    if (action === "extendTrial") {
      const days = Number(b.days);
      if (!Number.isInteger(days) || days < 1 || days > 365) return apiError("จำนวนวันไม่ถูกต้อง");
      const base = org.trialEndsAt && org.trialEndsAt > new Date() ? org.trialEndsAt : new Date();
      await prisma.organization.update({
        where: { id },
        data: { planStatus: "trialing", trialEndsAt: new Date(base.getTime() + days * 24 * 3600 * 1000) },
      });
      return ok();
    }
    if (action === "setPlan") {
      const plan = str(b.plan, 20) as PlanId;
      if (!PLAN_IDS.includes(plan)) return apiError("แพ็กเกจไม่ถูกต้อง");
      const until = new Date(`${str(b.until, 10)}T23:59:59+07:00`);
      if (Number.isNaN(until.getTime())) return apiError("วันหมดอายุไม่ถูกต้อง");
      await prisma.organization.update({ where: { id }, data: { plan, planStatus: "active", currentPeriodEnd: until } });
      return ok();
    }
    return apiError("action ไม่ถูกต้อง");
  } catch (e) {
    return fail(e);
  }
}
