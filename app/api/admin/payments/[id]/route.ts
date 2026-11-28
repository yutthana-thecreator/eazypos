import { prisma } from "@/lib/db";
import { isAdmin } from "@/lib/auth";
import { apiError, readJson, str } from "@/lib/context";
import { fail, ok } from "@/lib/http";
import { nextPeriodEnd, type BillingCycle } from "@/lib/plans";

export const runtime = "nodejs";

// แอดมินระบบ ยืนยัน/ปฏิเสธ คำขอชำระค่าแพ็ก
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return apiError("ไม่มีสิทธิ์", 401);
  try {
    const { id } = await params;
    const action = str((await readJson(req)).action, 10);
    if (action !== "confirm" && action !== "reject") return apiError("action ไม่ถูกต้อง");
    const adminEmail = process.env.ADMIN_EMAIL ?? "admin";

    await prisma.$transaction(async (tx) => {
      // เปลี่ยนสถานะแบบมีเงื่อนไข — กดยืนยันซ้ำ/สองแท็บพร้อมกัน ไม่ต่ออายุซ้ำ
      const r = await tx.paymentRequest.updateMany({
        where: { id, status: "pending" },
        data: { status: action === "confirm" ? "confirmed" : "rejected", reviewedAt: new Date(), reviewedBy: adminEmail },
      });
      if (r.count === 0) throw new NotPending();
      if (action === "confirm") {
        const pr = await tx.paymentRequest.findUniqueOrThrow({ where: { id }, include: { organization: true } });
        const newEnd = nextPeriodEnd(pr.organization.currentPeriodEnd ?? new Date(), pr.cycle as BillingCycle);
        await tx.organization.update({
          where: { id: pr.orgId },
          data: { plan: pr.plan, billingCycle: pr.cycle, planStatus: "active", currentPeriodEnd: newEnd },
        });
      }
    });
    return ok();
  } catch (e) {
    if (e instanceof NotPending) return apiError("ไม่พบคำขอ หรือถูกดำเนินการแล้ว", 404);
    return fail(e);
  }
}

class NotPending extends Error {}
