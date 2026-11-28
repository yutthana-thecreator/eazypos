import { setSessionStaff, verifyPassword } from "@/lib/auth";
import { apiError, getContext, readJson } from "@/lib/context";
import { ok } from "@/lib/http";
import { rateLimited, recordRate, rateLimitMessage } from "@/lib/rateLimit";
import { getLang } from "@/lib/i18n-server";

export const runtime = "nodejs";

// ออกจากโหมดพนักงาน → กลับเป็นสิทธิ์เจ้าของ ต้องใส่รหัสผ่านบัญชีเจ้าของ
export async function POST(req: Request) {
  const ctx = await getContext();
  if (!ctx) return apiError("กรุณาเข้าสู่ระบบ", 401, "unauthenticated");
  const password = String((await readJson(req)).password ?? "");
  if (await rateLimited("login")) return apiError(rateLimitMessage("login", (await getLang()) === "en"), 429);
  if (!verifyPassword(password, ctx.user.passwordHash)) {
    await recordRate("login");
    return apiError("รหัสผ่านไม่ถูกต้อง", 401);
  }
  await setSessionStaff(ctx.user.sessionToken, null);
  return ok();
}
