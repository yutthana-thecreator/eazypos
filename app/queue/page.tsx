import { requirePage } from "@/lib/context";
import { getLang } from "@/lib/i18n-server";
import QueueScreen from "./QueueScreen";

export const dynamic = "force-dynamic";

// จอเรียกคิว — เปิดบนจอ/แท็บเล็ตหน้าร้านให้ลูกค้าดู (เครื่องที่ล็อกอินร้านไว้)
export default async function QueuePage() {
  const ctx = await requirePage("kitchen");
  return <QueueScreen lang={await getLang()} shopName={ctx.shop.name} />;
}
