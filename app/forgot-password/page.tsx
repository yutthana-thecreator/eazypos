import { getLang } from "@/lib/i18n-server";
import ForgotForm from "./ForgotForm";

export const dynamic = "force-dynamic";

export default async function ForgotPage() {
  return <ForgotForm lang={await getLang()} />;
}
