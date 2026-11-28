import { redirect } from "next/navigation";
import { getContext } from "@/lib/context";
import { makeL } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import LogoutButton from "./LogoutButton";
import SupportLinks from "../SupportLinks";

export const dynamic = "force-dynamic";

export default async function SuspendedPage() {
  const ctx = await getContext();
  if (!ctx) redirect("/login");
  if (!ctx.org.suspended) redirect("/pos");
  const L = makeL(await getLang());
  return (
    <div className="auth-wrap">
      <div className="auth-card center">
        <h1>{L("บัญชีถูกระงับการใช้งาน", "Account suspended")}</h1>
        <p className="sub">{L("กรุณาติดต่อผู้ดูแลระบบเพื่อเปิดใช้งานอีกครั้ง", "Please contact support to reactivate your account")}</p>
        <SupportLinks title={L("ติดต่อทีมงาน EazyPOS", "Contact EazyPOS support")} />
        <LogoutButton label={L("ออกจากระบบ", "Log out")} />
      </div>
    </div>
  );
}
