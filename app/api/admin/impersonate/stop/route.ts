import { endImpersonationSession, getCurrentUser } from "@/lib/auth";
import { logAdmin } from "@/lib/adminAudit";
import { ok } from "@/lib/http";

export const runtime = "nodejs";

// จบการเข้าจัดการแทน → กลับหน้าแอดมิน (คุกกี้แอดมินยังอยู่)
export async function POST() {
  const user = await getCurrentUser();
  if (user?.impersonatedBy) {
    await logAdmin({ adminEmail: user.impersonatedBy, orgId: user.organization.id, orgName: user.organization.name, action: "impersonate_end" });
  }
  await endImpersonationSession();
  return ok({ home: "/admin" });
}
