import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getLang } from "@/lib/i18n-server";
import LoginForm from "./LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ reset?: string }> }) {
  if (await getCurrentUser()) redirect("/pos"); // ล็อกอินอยู่แล้ว → ไปหน้าขาย
  const lang = await getLang();
  return <LoginForm lang={lang} resetDone={(await searchParams).reset === "1"} />;
}
