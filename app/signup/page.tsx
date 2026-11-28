import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getLang } from "@/lib/i18n-server";
import { TRIAL_DAYS } from "@/lib/plans";
import SignupForm from "./SignupForm";

export const dynamic = "force-dynamic";

export default async function SignupPage() {
  if (await getCurrentUser()) redirect("/pos");
  return <SignupForm lang={await getLang()} trialDays={TRIAL_DAYS} />;
}
