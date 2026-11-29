// ============================================================================
//  Context ของคำขอ — ใคร (เจ้าของ/พนักงาน) กำลังทำงานที่ร้านไหน ด้วยสิทธิ์อะไร
//  ทุกหน้า/ทุก API ที่แตะข้อมูลร้านต้องผ่านไฟล์นี้ → ข้อมูลทุก query ต้องกรองด้วย ctx.shop.id เสมอ
//
//  เครื่องขาย 1 เครื่อง: เจ้าของล็อกอินด้วยอีเมล (ครั้งเดียว) → พนักงานเข้า "โหมดพนักงาน" ด้วย PIN
//  ไม่อยู่ในโหมดพนักงาน = สิทธิ์เจ้าของ (ทำได้ทุกอย่าง)
// ============================================================================
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { prisma } from "./db";
import { getCurrentUser, SHOP_COOKIE } from "./auth";
import { effectivePlan } from "./plans";
import { logAdmin } from "./adminAudit";
import { can, homeFor, type Role, type Capability } from "./roles";

export { can, homeFor, CAN, type Role, type Capability } from "./roles";

export const getContext = cache(async () => {
  const user = await getCurrentUser();
  if (!user) return null;
  const org = user.organization;

  // โหมดพนักงาน: ร้านถูกกำหนดตามพนักงาน (สลับสาขาไม่ได้)
  const staffId = user.staffId;
  if (staffId) {
    const staff = await prisma.staff.findFirst({
      where: { id: staffId, isActive: true, shop: { orgId: org.id } },
      include: { shop: true },
    });
    // แพ็กฟรี: พนักงานของสาขาที่เกินลิมิตใช้ไม่ได้
    const allowedShops = staff ? await prisma.shop.findMany({ where: { orgId: org.id }, orderBy: { createdAt: "asc" }, take: effectivePlan(org).maxShops, select: { id: true } }) : [];
    if (staff && allowedShops.some((s) => s.id === staff.shopId)) {
      const role = (["manager", "cashier", "kitchen"].includes(staff.role) ? staff.role : "cashier") as Role;
      return { user, org, shop: staff.shop, staff: { id: staff.id, name: staff.name, role }, role, actorName: staff.name, impersonatedBy: user.impersonatedBy };
    }
    // พนักงานถูกลบ/ปิดใช้ระหว่างที่ยังอยู่ในโหมดพนักงาน → ห้ามตกไปเป็นสิทธิ์เจ้าของ
    // ลบเซสชันของเครื่องนี้ทิ้ง (เจ้าของต้องล็อกอินใหม่) แล้วถือว่าไม่ได้ล็อกอิน
    await prisma.session.deleteMany({ where: { token: user.sessionToken } });
    return null;
  }

  // แพ็กฟรี (หมดทดลอง/หมดอายุ): ใช้ได้เฉพาะร้านแรก ๆ ตามลิมิต · สาขาที่เกินยังอยู่ครบ กลับมาใช้ได้เมื่อจ่าย
  const shops = await prisma.shop.findMany({ where: { orgId: org.id }, orderBy: { createdAt: "asc" }, take: effectivePlan(org).maxShops });
  if (shops.length === 0) return null; // สมัครสร้างร้านแรกให้เสมอ — ไม่ควรเกิด
  const want = (await cookies()).get(SHOP_COOKIE)?.value;
  const shop = shops.find((s) => s.id === want) ?? shops[0];
  // แอดมินเข้าจัดการแทน: ชื่อผู้ทำรายการในบิล/สต็อก/บัญชี = "แอดมิน (อีเมล)" ไม่ใช่ชื่อเจ้าของร้าน
  const actorName = user.impersonatedBy ? `แอดมิน (${user.impersonatedBy})` : user.name || user.email;
  return { user, org, shop, staff: null, role: "owner" as Role, actorName, impersonatedBy: user.impersonatedBy };
});

export type Ctx = NonNullable<Awaited<ReturnType<typeof getContext>>>;

/**
 * ใช้ในหน้า (server component): บังคับล็อกอิน + ไม่ถูกระงับ + แพ็กยังใช้ได้ + มีสิทธิ์
 *   const ctx = await requirePage("manage");
 */
export async function requirePage(cap?: Capability, opts: { allowInactive?: boolean } = {}): Promise<Ctx> {
  const ctx = await getContext();
  if (!ctx) redirect("/login");
  // แอดมินเข้าจัดการแทน: เข้าได้แม้ร้านถูกระงับหรือแพ็กหมดอายุ (เช่น ตั้งร้านให้ลูกค้าก่อนจ่าย)
  if (!ctx.impersonatedBy) {
    if (ctx.org.suspended) redirect("/suspended");
  }
  if (cap && !can(ctx.role, cap)) redirect(homeFor(ctx.role));
  return ctx;
}

export type ApiGuard = { ctx: Ctx; error?: undefined } | { ctx?: undefined; error: NextResponse };

export function apiError(message: string, status = 400, code?: string): NextResponse {
  return NextResponse.json({ ok: false, message, ...(code ? { code } : {}) }, { status });
}

/**
 * ใช้ใน API route ทุกเส้นที่ต้องล็อกอิน:
 *   const g = await requireApi("sell");
 *   if (g.error) return g.error;
 *   const { shop } = g.ctx;
 */
export async function requireApi(cap?: Capability, opts: { allowInactive?: boolean } = {}): Promise<ApiGuard> {
  const ctx = await getContext();
  if (!ctx) return { error: apiError("กรุณาเข้าสู่ระบบ", 401, "unauthenticated") };
  if (ctx.impersonatedBy) {
    // แอดมินเข้าจัดการแทน → บันทึกทุกคำขอที่แก้ข้อมูล (ไม่บันทึก GET) · ข้ามการเช็คระงับ/แพ็กหมดอายุ
    const h = await headers();
    const method = h.get("x-method") ?? "";
    if (method && method !== "GET" && method !== "HEAD") {
      await logAdmin({ adminEmail: ctx.impersonatedBy, orgId: ctx.org.id, orgName: ctx.org.name, action: "api", method, path: h.get("x-pathname") ?? undefined });
    }
    if (cap && !can(ctx.role, cap)) return { error: apiError("สิทธิ์ของผู้ใช้นี้ไม่พอสำหรับการทำรายการนี้", 403, "forbidden_role") };
    return { ctx };
  }
  if (ctx.org.suspended) return { error: apiError("บัญชีถูกระงับการใช้งาน — กรุณาติดต่อผู้ดูแลระบบ", 403, "suspended") };
  if (cap && !can(ctx.role, cap)) return { error: apiError("สิทธิ์ของผู้ใช้นี้ไม่พอสำหรับการทำรายการนี้", 403, "forbidden_role") };
  return { ctx };
}

/** อ่าน JSON body แบบไม่โยน error (body ว่าง/ผิดรูป = {}) */
export async function readJson(req: Request): Promise<Record<string, unknown>> {
  const j = await req.json().catch(() => null);
  return j && typeof j === "object" && !Array.isArray(j) ? (j as Record<string, unknown>) : {};
}

export function str(v: unknown, max = 200): string {
  return String(v ?? "").trim().slice(0, max);
}
