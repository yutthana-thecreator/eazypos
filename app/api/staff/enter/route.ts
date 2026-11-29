import { prisma } from "@/lib/db";
import { setSessionStaff, verifyPassword } from "@/lib/auth";
import { apiError, getContext, readJson, str } from "@/lib/context";
import { homeFor, type Role } from "@/lib/roles";
import { ok } from "@/lib/http";
import { effectivePlan } from "@/lib/plans";
import { clearRate, rateLimited, recordRate, rateLimitMessage } from "@/lib/rateLimit";
import { getLang } from "@/lib/i18n-server";

export const runtime = "nodejs";

// เข้าโหมดพนักงาน / เปลี่ยนพนักงาน ด้วย PIN — ต้องมี session ของเจ้าของบนเครื่องนี้อยู่แล้ว
// (ไม่ใช้ requireApi เพราะแพ็กหมดอายุก็ต้องสลับคนได้ — หน้าปลายทางกันเอง)
export async function POST(req: Request) {
  const ctx = await getContext();
  if (!ctx) return apiError("กรุณาเข้าสู่ระบบ", 401, "unauthenticated");
  const body = await readJson(req);
  const staffId = str(body.staffId, 40);
  const pin = str(body.pin, 12);

  // พนักงานต้องอยู่ร้านที่เครื่องนี้ใช้อยู่ (ไม่ให้ข้ามสาขา/ข้ามบัญชี)
  const staff = await prisma.staff.findFirst({ where: { id: staffId, shopId: ctx.shop.id, isActive: true } });
  if (!staff) return apiError("ไม่พบพนักงาน", 404);
  // แพ็กที่ใช้จริงมีพนักงานได้กี่คน (หมดทดลอง = แพ็กฟรี) → ใช้ได้เฉพาะคนแรก ๆ ที่เพิ่มไว้
  const plan = effectivePlan(ctx.org);
  const allowed = await prisma.staff.findMany({ where: { shopId: ctx.shop.id, isActive: true }, orderBy: { createdAt: "asc" }, take: plan.maxStaff, select: { id: true } });
  if (!allowed.some((s) => s.id === staff.id)) return apiError(`แพ็ก${plan.name.th}ใช้พนักงานได้ ${plan.maxStaff} คน — สมัครแพ็กรายเดือนเพื่อใช้พนักงานคนนี้`, 409, "plan_limit");

  // PIN ผิดครบ 5 ครั้ง → ล็อกพนักงานคนนั้น 15 นาที
  if (await rateLimited("pin", staff.id)) return apiError(rateLimitMessage("pin", (await getLang()) === "en"), 429);
  if (!verifyPassword(pin, staff.pinHash)) {
    await recordRate("pin", staff.id);
    return apiError("PIN ไม่ถูกต้อง", 401);
  }
  await clearRate("pin", staff.id);
  await setSessionStaff(ctx.user.sessionToken, staff.id);
  return ok({ home: homeFor(staff.role as Role) });
}
