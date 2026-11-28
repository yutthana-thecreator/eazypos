import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getLang } from "@/lib/i18n-server";
import { makeL } from "@/lib/i18n";
import LoginForm from "./LoginForm";
import SupportLinks from "../SupportLinks";

export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ reset?: string }> }) {
  if (await getCurrentUser()) redirect("/pos"); // ล็อกอินอยู่แล้ว → ไปหน้าขาย
  const lang = await getLang();
  const L = makeL(lang);
  return <LoginForm lang={lang} resetDone={(await searchParams).reset === "1"} support={<SupportLinks title={L("เข้าระบบไม่ได้? ติดต่อทีมงาน", "Can't sign in? Contact us")} />} />;
}
