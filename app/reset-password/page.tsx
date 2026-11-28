import { getLang } from "@/lib/i18n-server";
import ResetForm from "./ResetForm";

export const dynamic = "force-dynamic";

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  return <ResetForm lang={await getLang()} token={(await searchParams).token ?? ""} />;
}
