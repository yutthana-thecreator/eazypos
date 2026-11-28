import { prisma } from "@/lib/db";
import { requirePage } from "@/lib/context";
import { can } from "@/lib/roles";
import { bkkDate, isValidYmd } from "@/lib/dates";
import { getLang } from "@/lib/i18n-server";
import { toOrderDto } from "@/lib/orderDto";
import { validPromptpayId } from "@/lib/promptpay";
import BillsClient from "./BillsClient";

export const dynamic = "force-dynamic";

export default async function BillsPage({ searchParams }: { searchParams: Promise<{ tab?: string; date?: string }> }) {
  const ctx = await requirePage("sell");
  const { shop } = ctx;
  const sp = await searchParams;
  const tab = sp.tab === "history" ? "history" : "open";
  const date = isValidYmd(sp.date) ? sp.date : bkkDate();

  const [open, history] = await Promise.all([
    prisma.order.findMany({ where: { shopId: shop.id, status: "open" }, include: { items: true }, orderBy: { number: "asc" }, take: 300 }),
    tab === "history"
      ? prisma.order.findMany({
          // บิลที่รับเงินวันนั้น + บิลที่ยกเลิกซึ่งสร้างวันนั้น
          where: { shopId: shop.id, OR: [{ status: "paid", paidDate: date }, { status: "void", businessDate: date }] },
          include: { items: true },
          orderBy: { number: "desc" },
          take: 500,
        })
      : Promise.resolve([]),
  ]);

  return (
    <BillsClient
      lang={await getLang()}
      tab={tab}
      date={date}
      today={bkkDate()}
      initialOpen={open.map(toOrderDto)}
      history={history.map(toOrderDto)}
      canVoid={can(ctx.role, "voidOrder")}
      hasPromptpay={validPromptpayId(shop.promptpayId)}
      useKitchen={shop.useKitchen}
    />
  );
}
