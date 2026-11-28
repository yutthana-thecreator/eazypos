import { requirePage } from "@/lib/context";
import { getLang } from "@/lib/i18n-server";
import KitchenClient from "./KitchenClient";

export const dynamic = "force-dynamic";

export default async function KitchenPage() {
  const ctx = await requirePage("kitchen");
  return <KitchenClient lang={await getLang()} useKitchen={ctx.shop.useKitchen} />;
}
