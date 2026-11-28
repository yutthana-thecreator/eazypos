import { prisma } from "@/lib/db";
import { requirePage } from "@/lib/context";
import { bkkDate, monthStart, readRange } from "@/lib/dates";
import { getLang } from "@/lib/i18n-server";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, profitReport } from "@/lib/reports";
import AccountingClient from "./AccountingClient";

export const dynamic = "force-dynamic";

export default async function AccountingPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string }> }) {
  const ctx = await requirePage("manage");
  const sp = await searchParams;
  const today = bkkDate();
  // ค่าเริ่มต้น = เดือนนี้
  const { from, to } = readRange(sp.from ?? monthStart(today), sp.to ?? today);
  const [profit, entries] = await Promise.all([
    profitReport(ctx.shop.id, from, to),
    prisma.accountEntry.findMany({
      where: { shopId: ctx.shop.id, date: { gte: from, lte: to } },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      take: 1000,
      select: { id: true, date: true, type: true, category: true, amount: true, note: true, byName: true },
    }),
  ]);
  return (
    <AccountingClient
      lang={await getLang()}
      from={from}
      to={to}
      today={today}
      profit={profit}
      entries={entries}
      expenseCategories={EXPENSE_CATEGORIES}
      incomeCategories={INCOME_CATEGORIES}
    />
  );
}
