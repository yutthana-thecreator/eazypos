import { prisma } from "@/lib/db";
import { createImpersonationSession, isAdmin } from "@/lib/auth";
import { logAdmin } from "@/lib/adminAudit";
import { apiError } from "@/lib/context";
import { fail, ok } from "@/lib/http";

export const runtime = "nodejs";

// แอดมินระบบกด "เข้าจัดการร้าน" → เปิดเซสชันในนามเจ้าของร้าน 1 ชม. (คุกกี้แอดมินยังอยู่)
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return apiError("ไม่มีสิทธิ์", 401);
  try {
    const { id } = await params;
    const org = await prisma.organization.findUnique({ where: { id } });
    if (!org) return apiError("ไม่พบบัญชีร้าน", 404);
    const owner = await prisma.appUser.findFirst({ where: { orgId: id, role: "owner", isActive: true }, orderBy: { createdAt: "asc" } });
    if (!owner) return apiError("บัญชีนี้ไม่มีเจ้าของที่ใช้งานอยู่", 404);
    const adminEmail = process.env.ADMIN_EMAIL ?? "admin";
    await createImpersonationSession(owner.id, adminEmail);
    await logAdmin({ adminEmail, orgId: org.id, orgName: org.name, action: "impersonate_start" });
    return ok({ home: "/products" });
  } catch (e) {
    return fail(e);
  }
}
